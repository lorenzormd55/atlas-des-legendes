# Atlas des légendes

Atlas narratif en français consacré à Runeterra. Il réunit 173 portraits racontés en 616 étapes de lecture, 126 événements, 16 entrées géographiques ou thématiques, 45 lieux filtrables et les 66 sections du livre. Attention aux révélations, notamment sur les deux saisons d’Arcane.

## Explorer

Ouvre le fichier `public/index.html` ou lance `python3 -m http.server 8000 --directory public` depuis la racine du projet et visite http://localhost:8000.

- Touche un blason pour voir sa frise, puis sélectionne un lieu ou ouvre un événement. Piltover et Zaun partagent un repère. Utilise les boutons de leur fiche pour passer de l’une à l’autre.
- Dans Champions, sélectionne un personnage, puis Écouter. La barre d’étapes et la liste du récit permettent de revenir à un moment précis. La touche Espace met en pause et les flèches changent d’étape hors des champs et des boutons.
- Dans Livre, les noms soulignés ouvrent les parcours individuels. Le bouton d’information donne les sources et les conventions de lecture.

Les repères et les liaisons sont indicatifs. La carte montre les régions concernées sur un fond fixe. Elle ne reconstitue ni les anciennes frontières ni l’itinéraire exact des personnages. Les frises proposent un ordre narratif lorsque les dates manquent. Certains arcs se chevauchent.

## Voix

Si le navigateur propose une voix française au démarrage, elle est sélectionnée. Sinon, le lecteur propose Kokoro FR. Sa disponibilité et son éventuel recours à un service distant dépendent du navigateur et du système. Si aucune voix ne fonctionne, le texte défile selon sa longueur.

Kokoro FR utilise localement la voix ff_siwis. Au premier lancement, autorise le téléchargement du modèle quantifié (environ 92 Mo), du moteur et de la voix. Le chargement peut être long sur mobile. Le navigateur réutilise le modèle en cache si possible. Privilégie une adresse HTTPS ou localhost. Une connexion est nécessaire pour récupérer les composants externes. En cas d’échec, l’atlas réessaie avec la voix de l’appareil.

## Publier sur Render

Conserve `public` et `render.yaml` à la racine du dépôt Git. Aucun serveur applicatif, secret, compte de synthèse vocale ou abonnement audio n’est requis.

1. Connecte le dépôt à Render depuis **New → Static Site**.
2. Choisis la branche qui contient le projet. Laisse le répertoire racine vide. Indique `test -s public/index.html` comme commande de construction et `public` comme dossier à publier.
3. Lance le déploiement et ouvre l’adresse HTTPS. Vérifie la carte et teste le bouton Écouter.

Pour utiliser les en-têtes HTTP définis dans `render.yaml`, tu peux aussi créer le site avec **New → Blueprint** à la place du déploiement manuel. Choisis une seule méthode. L’offre gratuite est soumise aux quotas de bande passante et de construction de l’espace Render.

- [Hébergement statique](https://render.com/docs/static-sites)
- [Tarifs et limites](https://render.com/pricing)

## Modifier l’atlas

Le fichier `public/index.html` contient la structure, les données JSON dans le bloc `data` et le moteur vocal dans `voicescript`. Les clés R, H, E, A et P regroupent les régions, les portraits, les événements, les époques et les sections. Les parcours des personnages contiennent une copie des événements partagés. Conserve leurs identifiants si tu les modifies. Le fonctionnement de la carte, la recherche et la lecture sont dans `public/app.js`. Les styles sont dans `public/style.css`, les icônes et les chemins des images dans `public/assets.js`.

## Sources et crédits

Projet de fans non officiel et non commercial. Les liens vers les biographies et illustrations figurent dans l’atlas. Le fond de carte provient de [Riot Games via EarlyGame](https://earlygame.com/lol/lol-lore-runeterra). Les icônes Lucide sont accompagnées de leur licence. La voix optionnelle utilise [Kokoro ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), ONNX Runtime Web et [Piper Plus G2P](https://www.npmjs.com/package/@piper-plus/g2p).

Atlas des légendes was created under Riot Games’ “Legal Jibber Jabber” policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.
