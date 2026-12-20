import sharp from 'sharp';
import jsQR from 'jsqr';

export async function decodeShareQr(image,crop,modules) {
  const {data,info}=await sharp(image).extract(crop).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  // Normalize at the centers of the rendered modules before decoding.
  const side=modules*4;
  const normalized=new Uint8ClampedArray(side*side*4);
  const unit=info.width/modules;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const row=Math.floor((Math.floor(y/4)+.5)*unit);
    const column=Math.floor((Math.floor(x/4)+.5)*unit);
    const src=(row*info.width+column)*4;
    normalized.set(data.subarray(src,src+4),(y*side+x)*4);
  }
  return jsQR(normalized,side,side)?.data;
}
