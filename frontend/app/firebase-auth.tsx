'use client';
import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';
import type {Auth,User} from 'firebase/auth';
// @ts-ignore shared configuration validator
import {hasFirebaseAuthConfig} from '../lib/firebase-auth-config.mjs';

import {matchesReauthenticationRequest,reauthenticationRequestId} from '../lib/firebase-auth-flow.mjs';

type ReauthenticationPurpose='changePassword'|'changeEmail'|'deleteAccount';
type ReauthenticationRequest={id:string;uid:string;purpose:ReauthenticationPurpose;createdAt:number};
type AuthValue={
 configured:boolean;ready:boolean;user:User|null;error:string;
 begin:(rememberOnDevice?:boolean)=>Promise<void>;
 signIn:(email:string,password:string)=>Promise<void>;
 register:(email:string,password:string,beforeVerification?:(account:User)=>Promise<void>)=>Promise<User>;
 sendEmailLink:(email:string)=>Promise<void>;
 isEmailSignInLink:(emailLink:string)=>Promise<boolean>;
 completeEmailLink:(email:string,emailLink:string,allowNewAccount?:boolean)=>Promise<User>;
 requestReauthenticationLink:(user:User,purpose:'changePassword'|'changeEmail'|'deleteAccount')=>Promise<void>;
 pendingReauthentication:(user:User,id?:string)=>ReauthenticationRequest|null;
 reauthenticateWithEmailLink:(user:User,emailLink:string)=>Promise<ReauthenticationPurpose>;
 resetPassword:(email:string)=>Promise<void>;
 changePassword:(user:User,password:string)=>Promise<void>;
 changeEmail:(user:User,email:string,password:string)=>Promise<void>;
 changeEmailWithCurrentSession:(user:User,email:string)=>Promise<void>;
 deleteAccount:(user:User,password:string)=>Promise<void>;
 deleteAccountWithCurrentSession:(user:User)=>Promise<void>;
 signOut:()=>Promise<void>;
 sendVerification:(user:User)=>Promise<void>;
 refreshUser:(user:User)=>Promise<void>;
};
const AuthContext=createContext<AuthValue|null>(null);
type FirebaseImportMeta=ImportMeta&{env:{VITE_FIREBASE_API_KEY?:string;VITE_FIREBASE_AUTH_DOMAIN?:string;VITE_FIREBASE_PROJECT_ID?:string;VITE_FIREBASE_APP_ID?:string;VITE_FIREBASE_AUTH_EMULATOR_HOST?:string}};
const firebaseEnv=(import.meta as FirebaseImportMeta).env;
const authConfig={apiKey:firebaseEnv.VITE_FIREBASE_API_KEY,authDomain:firebaseEnv.VITE_FIREBASE_AUTH_DOMAIN,projectId:firebaseEnv.VITE_FIREBASE_PROJECT_ID,appId:firebaseEnv.VITE_FIREBASE_APP_ID};
export const firebaseAuthConfigured=hasFirebaseAuthConfig({VITE_FIREBASE_API_KEY:authConfig.apiKey,VITE_FIREBASE_AUTH_DOMAIN:authConfig.authDomain,VITE_FIREBASE_PROJECT_ID:authConfig.projectId,VITE_FIREBASE_APP_ID:authConfig.appId});
const configured=firebaseAuthConfigured;
const authEmulatorHost=firebaseEnv.VITE_FIREBASE_AUTH_EMULATOR_HOST;
const localSessionKey='bg-firebase-auth-remembered';
const rememberChoiceKey='bg-firebase-auth-remember-choice';
const emailLinkKey='bg-firebase-email-link-address';
const reauthenticationKey='bg-firebase-auth-reauthentication';
let clientAuthPromise:Promise<Auth>|null=null;
let clientAuthRemember:boolean|null=null;

async function clientAuth(rememberOnDevice?:boolean){
 if(!configured)throw Error('Firebase configuration missing');
 const appSdk=await import('firebase/app'),authSdk=await import('firebase/auth');
 if(!clientAuthPromise){
  clientAuthPromise=(async()=>{
   const app=appSdk.getApps().find(item=>item.name==='bergedorf-public-auth')||appSdk.initializeApp(authConfig,'bergedorf-public-auth');
   let remember=rememberOnDevice??false;try{if(rememberOnDevice===undefined)remember=localStorage.getItem(localSessionKey)==='1'}catch{}
   // Supplying persistence during initialization prevents Firebase's default
   // persistence fallback from inspecting additional storage mechanisms.
   clientAuthRemember=remember;
   const auth=authSdk.initializeAuth(app,{persistence:remember?authSdk.browserLocalPersistence:authSdk.browserSessionPersistence});
   if(authEmulatorHost){
    const url=new URL(authEmulatorHost);
    if(typeof location==='undefined'||!['localhost','127.0.0.1'].includes(location.hostname)||!['localhost','127.0.0.1'].includes(url.hostname))throw Error('Firebase-Auth-Emulator ist ausschließlich in der lokalen Vorschau zulässig.');
    authSdk.connectAuthEmulator(auth,authEmulatorHost,{disableWarnings:true});
   }
   return auth;
  })();
 }
 const auth=await clientAuthPromise;
 if(rememberOnDevice!==undefined&&clientAuthRemember!==rememberOnDevice){await authSdk.setPersistence(auth,rememberOnDevice?authSdk.browserLocalPersistence:authSdk.browserSessionPersistence);clientAuthRemember=rememberOnDevice}
 return auth;
}

function actionUrl(hash:string){return location.origin+location.pathname+hash}
function pendingReauthentication(account:User,id?:string):ReauthenticationRequest|null{
 try{
  const request=JSON.parse(sessionStorage.getItem(reauthenticationKey)||'null');
  return matchesReauthenticationRequest(request,id??request?.id,account.uid)?request:null;
 }catch{return null}
}

async function deleteAuthenticatedAccount(account:User){
 const sdk=await import('firebase/auth');
 try{await (await import('./notification-store')).lockAndDeleteNotificationPreferences(account)}
 catch(error){throw Object.assign(new Error('Löschsperre konnte nicht bestätigt werden.'),{code:(error as {code?:string})?.code,stage:'delete-notifications'})}
 try{await sdk.deleteUser(account)}
 catch(error){
  const code=(error as {code?:string})?.code;
  throw Object.assign(new Error('Firebase-Authentifizierungskonto konnte nicht gelöscht werden.'),{code,stage:'delete-auth-account'});
 }
}

export function useFirebaseAuth(){const value=useContext(AuthContext);if(!value)throw new Error('AuthProvider missing');return value}
export function AuthProvider({children}:{children:React.ReactNode}){
 const [ready,setReady]=useState(false),[user,setUser]=useState<User|null>(null),[error,setError]=useState('');
 // Loading this provider must not initialize Firebase or restore a stored session.
 // The account service starts only after the visitor explicitly opens it.
 const [requested,setRequested]=useState(false);
 const [signOutFn,setSignOutFn]=useState<(()=>Promise<void>)|null>(null),[loadError,setLoadError]=useState('');
 useEffect(()=>{if(!configured||!requested)return;let active=true,unsubscribe=()=>{};(async()=>{try{const authSdk=await import('firebase/auth'),auth=await clientAuth();if(!active)return;setSignOutFn(()=>()=>authSdk.signOut(auth));unsubscribe=authSdk.onAuthStateChanged(auth,next=>{if(!active)return;if(next){try{const choice=sessionStorage.getItem(rememberChoiceKey);if(choice==='1')localStorage.setItem(localSessionKey,'1');else if(choice==='0')localStorage.removeItem(localSessionKey);if(choice!==null)sessionStorage.removeItem(rememberChoiceKey)}catch{}}setUser(next);setReady(true);setError('')},()=>{if(active){setUser(null);setReady(true);setError('Der Anmeldestatus konnte nicht geladen werden. Bitte laden Sie die Seite erneut.')}})}catch{if(active){setReady(true);setLoadError('Der Anmeldedienst ist derzeit nicht erreichbar. Bitte versuchen Sie es später erneut.')}}})();return()=>{active=false;unsubscribe()}},[requested]);
 const value=useMemo<AuthValue>(()=>({configured,ready,user,error:error||loadError,
  begin:async(rememberOnDevice)=>{if(!configured){setError('Die Anmeldung ist noch nicht eingerichtet.');return}try{let keep=rememberOnDevice??false;try{if(rememberOnDevice===undefined)keep=sessionStorage.getItem(rememberChoiceKey)==='1'||(sessionStorage.getItem(rememberChoiceKey)===null&&localStorage.getItem(localSessionKey)==='1');sessionStorage.setItem(rememberChoiceKey,keep?'1':'0')}catch{}await clientAuth(keep);setLoadError('');setRequested(true)}catch{setLoadError('Der Anmeldedienst konnte nicht geöffnet werden. Bitte prüfen Sie Ihre Browsereinstellungen und versuchen Sie es erneut.')}},
  signIn:async(email,password)=>{const a=await clientAuth(),sdk=await import('firebase/auth');await sdk.signInWithEmailAndPassword(a,email,password)},
  register:async(email,password,beforeVerification)=>{const a=await clientAuth(),sdk=await import('firebase/auth');const credential=await sdk.createUserWithEmailAndPassword(a,email,password);await beforeVerification?.(credential.user);await sdk.sendEmailVerification(credential.user,{url:actionUrl('#anmelden'),handleCodeInApp:false});return credential.user},
  sendEmailLink:async email=>{const a=await clientAuth(),sdk=await import('firebase/auth');await sdk.sendSignInLinkToEmail(a,email,{url:actionUrl('#anmelden'),handleCodeInApp:true});try{sessionStorage.setItem(emailLinkKey,email)}catch{}},
  isEmailSignInLink:async emailLink=>{const a=await clientAuth(),sdk=await import('firebase/auth');return sdk.isSignInWithEmailLink(a,emailLink)},
  completeEmailLink:async(email,emailLink,allowNewAccount=true)=>{const a=await clientAuth(),sdk=await import('firebase/auth');if(!sdk.isSignInWithEmailLink(a,emailLink))throw Error('Der Anmeldelink ist ungültig oder abgelaufen. Fordern Sie bitte einen neuen Link an.');const credential=await sdk.signInWithEmailLink(a,email,emailLink);try{sessionStorage.removeItem(emailLinkKey);sessionStorage.removeItem(reauthenticationKey)}catch{}if(!allowNewAccount&&sdk.getAdditionalUserInfo(credential)?.isNewUser){await deleteAuthenticatedAccount(credential.user);throw Object.assign(new Error('Kein bestehendes Konto gefunden.'),{code:'auth/no-existing-account'})}return credential.user},
  requestReauthenticationLink:async(account,purpose)=>{
   if(!account.email)throw Error('Für dieses Konto ist keine bestätigte E-Mail-Adresse verfügbar.');
   const a=await clientAuth(),sdk=await import('firebase/auth');
   if(a.currentUser?.uid!==account.uid)throw Object.assign(new Error('Account changed'),{code:'auth/user-mismatch'});
   const id=crypto.randomUUID();
   const request={id,uid:account.uid,purpose,createdAt:Date.now()};
   sessionStorage.setItem(reauthenticationKey,JSON.stringify(request));
   try{
    await sdk.sendSignInLinkToEmail(a,account.email,{url:actionUrl('?bgReauth='+id+'#konto'),handleCodeInApp:true});
   }catch(error){
    if(pendingReauthentication(account,id))sessionStorage.removeItem(reauthenticationKey);
    throw error;
   }
  },
  pendingReauthentication,
  reauthenticateWithEmailLink:async(account,emailLink)=>{
   const id=reauthenticationRequestId(emailLink,location.origin);
   const request=id?pendingReauthentication(account,id):null;
   const a=await clientAuth(),sdk=await import('firebase/auth');
   if(!request||!account.email||a.currentUser?.uid!==account.uid)throw Object.assign(new Error('Account or request changed'),{code:'auth/user-mismatch'});
   if(!sdk.isSignInWithEmailLink(a,emailLink))throw Object.assign(new Error('Invalid email action'),{code:'auth/invalid-action-code'});
   const credential=sdk.EmailAuthProvider.credentialWithLink(account.email,emailLink);
   const result=await sdk.reauthenticateWithCredential(account,credential);
   await sdk.getIdTokenResult(result.user,true);
   if(pendingReauthentication(account,request.id))sessionStorage.removeItem(reauthenticationKey);
   return request.purpose;
  },
  resetPassword:async email=>{const a=await clientAuth(),sdk=await import('firebase/auth');await sdk.sendPasswordResetEmail(a,email,{url:actionUrl('#anmelden'),handleCodeInApp:false})},
  changePassword:async(account,password)=>{const sdk=await import('firebase/auth');await sdk.updatePassword(account,password)},
  changeEmail:async(account,email,password)=>{const sdk=await import('firebase/auth');const credential=sdk.EmailAuthProvider.credential(account.email||'',password);await sdk.reauthenticateWithCredential(account,credential);await sdk.verifyBeforeUpdateEmail(account,email,{url:actionUrl('#konto'),handleCodeInApp:false})},
  changeEmailWithCurrentSession:async(account,email)=>{const sdk=await import('firebase/auth');await sdk.verifyBeforeUpdateEmail(account,email,{url:actionUrl('#konto'),handleCodeInApp:false})},
  deleteAccount:async(account,password)=>{const sdk=await import('firebase/auth');const credential=sdk.EmailAuthProvider.credential(account.email||'',password);await sdk.reauthenticateWithCredential(account,credential);await deleteAuthenticatedAccount(account)},
  deleteAccountWithCurrentSession:deleteAuthenticatedAccount,
  signOut:async()=>{await signOutFn?.();try{sessionStorage.removeItem(rememberChoiceKey);sessionStorage.removeItem(emailLinkKey);sessionStorage.removeItem(reauthenticationKey);localStorage.removeItem(localSessionKey)}catch{}setUser(null);setRequested(false);setReady(false)},
  sendVerification:async account=>{const sdk=await import('firebase/auth');await sdk.sendEmailVerification(account,{url:actionUrl('#anmelden'),handleCodeInApp:false})},
  refreshUser:async account=>{const sdk=await import('firebase/auth');await sdk.reload(account);setUser(account)}
 }),[ready,user,error,loadError,signOutFn]);
 return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
