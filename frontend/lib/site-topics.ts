import {sections} from './data';
import {navigationItems} from './main-navigation.mjs';

export const mainNavigation = navigationItems(sections);
export const notificationTopics = mainNavigation.map(item => ({
  id: item.id,
  label: item.id === 'start'
    ? 'Startseite – allgemeine Neuigkeiten'
    : sections.find(section => section.id === item.id)?.label ?? item.label
}));
