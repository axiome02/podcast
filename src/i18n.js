/**
 * Tiny translation helper. Elements with `data-i18n="key"` get their text
 * replaced; `data-i18n-title` and `data-i18n-placeholder` set attributes.
 * To add a language, copy the `en` block and translate the values.
 */
const messages = {
  en: {
    tagline: 'Edit your podcast audio and turn it into a shareable video.',
    'step1.title': 'Import your audio',
    'step1.drop': 'Drop your audio file here',
    'step1.or': 'or',
    'step1.browse': 'Choose a file',
    'step1.formats': 'MP3, WAV, M4A, OGG, FLAC… Your file stays on your computer.',
    'step1.demo': 'Try with a demo sound',
    'step1.loading': 'Reading the audio…',
    'step1.error': 'This file could not be read. Try another format (MP3 or WAV).',
    'step1.replace': 'Replace',
    'step2.title': 'Edit the audio',
    'step2.hint': 'Click to move the playhead. Click and drag to select a part. Space = play/pause.',
    'step2.play': 'Play',
    'step2.pause': 'Pause',
    'step2.playSelection': 'Play selection',
    'step2.selection': 'Selection',
    'step2.from': 'from',
    'step2.to': 'to',
    'step2.noSelection': 'No selection: drag on the waveform.',
    'step2.clear': 'Clear',
    'step2.onSelection': 'On the selection',
    'step2.cut': 'Delete',
    'step2.cutHelp': 'Removes the selected part',
    'step2.trim': 'Keep only this',
    'step2.trimHelp': 'Removes everything outside the selection',
    'step2.fadeIn': 'Fade in',
    'step2.fadeOut': 'Fade out',
    'step2.volume': 'Volume',
    'step2.apply': 'Apply',
    'step2.wholeEpisode': 'On the whole episode',
    'step2.normalize': 'Normalize volume',
    'step2.normalizeHelp': 'Makes the episode as loud as possible without distortion',
    'step2.silences': 'Shorten silences',
    'step2.silencesHelp': 'Pauses longer than the limit are shortened',
    'step2.silenceMax': 'Max pause (s)',
    'step2.threshold': 'Silence below (dB)',
    'step2.undo': 'Undo',
    'step2.redo': 'Redo',
    'step2.exportWav': 'Download audio (WAV)',
    'step2.removed': '{n} s removed',
    'step3.title': 'Design the visual',
    'step3.episode': 'Episode',
    'step3.titleLabel': 'Title',
    'step3.subtitleLabel': 'Subtitle',
    'step3.titlePlaceholder': 'Episode 12 — My great guest',
    'step3.subtitlePlaceholder': 'My podcast',
    'step3.style': 'Style',
    'step3.styleHelp': 'A style is reusable: save it once, use it for every episode.',
    'step3.builtin': 'Built-in styles',
    'step3.mine': 'My styles',
    'step3.save': 'Save style',
    'step3.delete': 'Delete',
    'step3.exportStyle': 'Export .json',
    'step3.importStyle': 'Import .json',
    'step3.saveName': 'Name of this style:',
    'step3.saved': 'Style “{name}” saved.',
    'step3.importError': 'This file is not a valid style.',
    'step3.storageError': 'Could not save: browser storage is full (try a smaller cover image).',
    'step3.format': 'Format',
    'format.square': 'Square 1:1',
    'format.portrait': 'Vertical 9:16',
    'format.landscape': 'Horizontal 16:9',
    'step3.background': 'Background',
    'bg.solid': 'Solid color',
    'bg.linear': 'Linear gradient',
    'bg.radial': 'Radial gradient',
    'step3.angle': 'Angle',
    'step3.visualization': 'Visualization',
    'wave.bars': 'Bars',
    'wave.mirror': 'Mirrored bars',
    'wave.line': 'Wave',
    'wave.circle': 'Circle',
    'step3.color': 'Color',
    'step3.barCount': 'Detail',
    'step3.sensitivity': 'Intensity',
    'step3.cover': 'Cover image',
    'step3.chooseImage': 'Choose an image',
    'step3.removeImage': 'Remove',
    'step3.shape': 'Shape',
    'shape.rounded': 'Rounded',
    'shape.circle': 'Circle',
    'shape.square': 'Square',
    'step3.text': 'Text',
    'step3.font': 'Font',
    'font.sans': 'Modern',
    'font.serif': 'Classic',
    'font.mono': 'Typewriter',
    'font.rounded': 'Friendly',
    'step3.progressBar': 'Progress bar',
    'step3.show': 'Show',
    'step4.title': 'Export',
    'step4.video': 'Export video',
    'step4.image': 'Export image (PNG)',
    'step4.cancel': 'Cancel',
    'step4.recording': 'Recording the video… {p}% — keep this tab visible.',
    'step4.done': 'Video ready!',
    'step4.unsupported': 'Your browser cannot record video. Try a recent Chrome, Edge or Firefox.',
    'step4.note': 'The export runs in real time: a 10-minute episode takes 10 minutes.',
    footer: 'Free and open source software (MIT). Everything happens in your browser.',
  },
  fr: {
    tagline: 'Montez l’audio de votre podcast et transformez-le en vidéo à partager.',
    'step1.title': 'Importer votre audio',
    'step1.drop': 'Déposez votre fichier audio ici',
    'step1.or': 'ou',
    'step1.browse': 'Choisir un fichier',
    'step1.formats': 'MP3, WAV, M4A, OGG, FLAC… Votre fichier reste sur votre ordinateur.',
    'step1.demo': 'Essayer avec un son de démo',
    'step1.loading': 'Lecture de l’audio…',
    'step1.error': 'Ce fichier n’a pas pu être lu. Essayez un autre format (MP3 ou WAV).',
    'step1.replace': 'Remplacer',
    'step2.title': 'Éditer l’audio',
    'step2.hint': 'Cliquez pour déplacer la tête de lecture. Cliquez-glissez pour sélectionner un passage. Espace = lecture/pause.',
    'step2.play': 'Lecture',
    'step2.pause': 'Pause',
    'step2.playSelection': 'Écouter la sélection',
    'step2.selection': 'Sélection',
    'step2.from': 'de',
    'step2.to': 'à',
    'step2.noSelection': 'Aucune sélection : glissez sur la forme d’onde.',
    'step2.clear': 'Effacer',
    'step2.onSelection': 'Sur la sélection',
    'step2.cut': 'Supprimer',
    'step2.cutHelp': 'Retire le passage sélectionné',
    'step2.trim': 'Garder uniquement',
    'step2.trimHelp': 'Retire tout ce qui est hors de la sélection',
    'step2.fadeIn': 'Fondu d’entrée',
    'step2.fadeOut': 'Fondu de sortie',
    'step2.volume': 'Volume',
    'step2.apply': 'Appliquer',
    'step2.wholeEpisode': 'Sur tout l’épisode',
    'step2.normalize': 'Normaliser le volume',
    'step2.normalizeHelp': 'Rend l’épisode aussi fort que possible sans saturer',
    'step2.silences': 'Raccourcir les silences',
    'step2.silencesHelp': 'Les pauses plus longues que la limite sont raccourcies',
    'step2.silenceMax': 'Pause max (s)',
    'step2.threshold': 'Silence sous (dB)',
    'step2.undo': 'Annuler',
    'step2.redo': 'Rétablir',
    'step2.exportWav': 'Télécharger l’audio (WAV)',
    'step2.removed': '{n} s retirées',
    'step3.title': 'Créer le visuel',
    'step3.episode': 'Épisode',
    'step3.titleLabel': 'Titre',
    'step3.subtitleLabel': 'Sous-titre',
    'step3.titlePlaceholder': 'Épisode 12 — Mon super invité',
    'step3.subtitlePlaceholder': 'Mon podcast',
    'step3.style': 'Style',
    'step3.styleHelp': 'Un style est réutilisable : enregistrez-le une fois, utilisez-le pour chaque épisode.',
    'step3.builtin': 'Styles intégrés',
    'step3.mine': 'Mes styles',
    'step3.save': 'Enregistrer le style',
    'step3.delete': 'Supprimer',
    'step3.exportStyle': 'Exporter .json',
    'step3.importStyle': 'Importer .json',
    'step3.saveName': 'Nom de ce style :',
    'step3.saved': 'Style « {name} » enregistré.',
    'step3.importError': 'Ce fichier n’est pas un style valide.',
    'step3.storageError': 'Enregistrement impossible : le stockage du navigateur est plein (essayez une image plus petite).',
    'step3.format': 'Format',
    'format.square': 'Carré 1:1',
    'format.portrait': 'Vertical 9:16',
    'format.landscape': 'Horizontal 16:9',
    'step3.background': 'Fond',
    'bg.solid': 'Couleur unie',
    'bg.linear': 'Dégradé linéaire',
    'bg.radial': 'Dégradé radial',
    'step3.angle': 'Angle',
    'step3.visualization': 'Visualisation',
    'wave.bars': 'Barres',
    'wave.mirror': 'Barres miroir',
    'wave.line': 'Onde',
    'wave.circle': 'Cercle',
    'step3.color': 'Couleur',
    'step3.barCount': 'Détail',
    'step3.sensitivity': 'Intensité',
    'step3.cover': 'Image de couverture',
    'step3.chooseImage': 'Choisir une image',
    'step3.removeImage': 'Retirer',
    'step3.shape': 'Forme',
    'shape.rounded': 'Arrondie',
    'shape.circle': 'Cercle',
    'shape.square': 'Carrée',
    'step3.text': 'Texte',
    'step3.font': 'Police',
    'font.sans': 'Moderne',
    'font.serif': 'Classique',
    'font.mono': 'Machine à écrire',
    'font.rounded': 'Amicale',
    'step3.progressBar': 'Barre de progression',
    'step3.show': 'Afficher',
    'step4.title': 'Exporter',
    'step4.video': 'Exporter la vidéo',
    'step4.image': 'Exporter l’image (PNG)',
    'step4.cancel': 'Annuler',
    'step4.recording': 'Enregistrement de la vidéo… {p} % — gardez cet onglet visible.',
    'step4.done': 'Vidéo prête !',
    'step4.unsupported': 'Votre navigateur ne peut pas enregistrer de vidéo. Essayez un Chrome, Edge ou Firefox récent.',
    'step4.note': 'L’export se fait en temps réel : un épisode de 10 minutes prend 10 minutes.',
    footer: 'Logiciel libre et open source (MIT). Tout se passe dans votre navigateur.',
  },
};

export const LANGUAGES = Object.keys(messages);
const STORAGE_KEY = 'wavecast.lang';

function initialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && messages[saved]) return saved;
  } catch {
    /* storage unavailable */
  }
  const browser = (navigator.language || 'en').slice(0, 2);
  return messages[browser] ? browser : 'en';
}

let language = initialLanguage();

export const getLanguage = () => language;

/** Translates `key`, replacing `{name}` placeholders with `params.name`. */
export function t(key, params = {}) {
  const text = messages[language][key] ?? messages.en[key] ?? key;
  return text.replace(/\{(\w+)\}/g, (_, name) => params[name] ?? '');
}

/** Translates every marked element inside `root`. */
export function translatePage(root = document) {
  document.documentElement.lang = language;
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-title]').forEach((el) => (el.title = t(el.dataset.i18nTitle)));
  root
    .querySelectorAll('[data-i18n-placeholder]')
    .forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
}

export function setLanguage(next) {
  if (!messages[next]) return;
  language = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* storage unavailable */
  }
  translatePage();
}
