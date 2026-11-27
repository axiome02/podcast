# Wavecast

**Wavecast est un studio de podcast libre et open source qui fonctionne dans votre navigateur.**
Déposez votre audio, éditez-le, choisissez un style visuel réutilisable pour
chaque épisode, puis exportez une vidéo prête pour YouTube, Instagram, TikTok ou LinkedIn.

🇬🇧 [Read in English](README.md)

![Éditeur Wavecast](docs/screenshot-app.png)

## Fonctionnement en 3 étapes

1. **Importer :** déposez un fichier audio (MP3, WAV, M4A, OGG, FLAC…) ou essayez le son de démo.
2. **Éditer l’audio :**
   - sélectionnez un passage de la forme d’onde pour le **supprimer**, le **garder uniquement**, ajouter un **fondu** d’entrée/de sortie ou changer son **volume**
   - **normalisez** le volume de tout l’épisode
   - **raccourcissez les silences** automatiquement
   - **annulez / rétablissez** chaque étape, puis **téléchargez l’audio édité** en WAV
3. **Créer le visuel et exporter :**
   - choisissez un **format** : carré 1:1, vertical 9:16 ou horizontal 16:9
   - choisissez un **style** : fond, visualisation animée (barres, barres miroir, onde, cercle), couleurs, police, image de couverture, barre de progression
   - **enregistrez votre style** pour le réutiliser à chaque épisode, ou **exportez-le en fichier `.json`** pour le partager
   - **exportez la vidéo** (MP4 ou WebM selon le navigateur) ou une **image PNG**

**Confidentialité :** tout se passe sur votre ordinateur. Votre audio n’est jamais envoyé sur internet.

## Démarrer

Il faut [Node.js](https://nodejs.org) 20 ou plus récent.

```bash
npm install
npm run dev        # ouvre l’application sur http://localhost:5173
```

| Commande | Rôle |
| --- | --- |
| `npm test` | Lance les tests unitaires (Vitest) |
| `npm run build` | Construit le site statique dans `dist/` |
| `npm run preview` | Sert le site construit en local |

Le site construit est entièrement statique. La GitHub Action incluse le publie
automatiquement sur **GitHub Pages**.

## Styles réutilisables

Un **style** décrit l’apparence des épisodes, pas leur contenu : le titre et le
sous-titre appartiennent à l’épisode, tout le reste appartient au style. Un style
est un simple fichier JSON (voir l’exemple dans le [README anglais](README.md#reusable-styles)).

- Les styles enregistrés sont gardés dans le navigateur et listés dans **Mes styles**.
- L’image de couverture est intégrée au style (redimensionnée) : un fichier de style se suffit à lui-même.
- Les fichiers importés sont vérifiés : les valeurs invalides sont remplacées par les valeurs par défaut.

## Organisation du code

Le code est en JavaScript simple (modules ES), sans framework, pour rester lisible.
La structure détaillée est décrite dans le [README anglais](README.md#project-structure) :

- `src/audio/` : édition, analyse, lecture et export de l’audio
- `src/visual/` : les styles et le dessin de chaque image
- `src/export/` : l’enregistrement de la vidéo
- `src/ui/` : la forme d’onde interactive
- `src/main.js` : relie l’interface à ces modules

## Limites

- L’export vidéo se fait **en temps réel** (10 minutes d’épisode = 10 minutes d’export), et l’onglet doit rester visible.
- Le format dépend du navigateur : Chrome/Edge récents produisent du **MP4**, Firefox du **WebM**.
  Pour convertir : `ffmpeg -i episode.webm -c:v libx264 -c:a aac episode.mp4`
- Les épisodes très longs utilisent beaucoup de mémoire (environ 10 Mo par minute en stéréo).

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md). Les contributions sont les bienvenues, en français comme en anglais.

## Licence

[MIT](LICENSE) : libre d’utiliser, modifier et partager.
