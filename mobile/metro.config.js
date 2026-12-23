const path = require('node:path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const WEB = path.resolve(__dirname, '../application/src');
config.watchFolders = [WEB];
// Le code partagé vit dans ../application/src. Ses bibliothèques se cherchent ici, sinon React serait chargé en double.
const ICI = path.join(__dirname, 'src', 'Anatomie.tsx');
config.resolver.resolveRequest = (contexte, nom, plateforme) => {
  const partage = !nom.startsWith('.') && !path.isAbsolute(nom) && contexte.originModulePath.startsWith(WEB);
  return contexte.resolveRequest(partage ? { ...contexte, originModulePath: ICI } : contexte, nom, plateforme);
};
module.exports = config;
