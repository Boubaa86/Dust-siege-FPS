# NOVA AI × WARWORLD — intégration

## Objectif

Ajouter NOVA MODEL 1.0 à WARWORLD sans remplacer les systèmes actuels. NOVA reste une application indépendante ; WARWORLD l'utilise comme service d'assistance et comme conseiller tactique ponctuel.

## Architecture actuelle

- Modèle : NOVA MODEL 1.0 (Qwen 2.5 1.5B + adaptateur LoRA), hébergé dans le runtime NOVA existant.
- Relais : Supabase Edge Function `nova-chat` (déjà déployée, JWT obligatoire).
- Frontend : `public/nova-warworld-bridge.js`.
- Décisions locales : `ai-core/tactical-ai.js`, avec politique de secours déterministe.
- Entraînement expérimental : Kaggle notebook `ai-core/WARWORLD_AI_CORE_KAGGLE.ipynb`.

Le navigateur appelle uniquement le relais Supabase avec la session de l'utilisateur. L'URL du modèle et la clé NOVA restent des secrets côté Edge Function ; elles ne doivent jamais être copiées dans le HTML ou le dépôt.

## Fonctionnalités présentes dans cette branche

### Assistant NOVA
Un bouton flottant « NOVA AI » ouvre une petite fenêtre de discussion. Il appelle la fonction `nova-chat` avec une conversation dédiée à WARWORLD. Une connexion à un compte WARWORLD est nécessaire car la fonction exige un JWT Supabase. En mode invité, le jeu continue normalement ; l'assistant affiche qu'une connexion est nécessaire.

### NOVA Tactical
L'API globale `window.WarworldNova.decideTactical(actorId, state)` demande à NOVA une décision structurée parmi six actions autorisées. La réponse est validée avant d'être acceptée. En cas d'absence de session, d'erreur, de réponse invalide ou de délai dépassé, le module retourne une décision locale de secours.

Les requêtes tactiques sont limitées par acteur (12 secondes par défaut). Elles ne doivent jamais être appelées à chaque frame.

### Actions disponibles
- `attack`
- `take_cover`
- `retreat`
- `flank`
- `support`
- `reload`

## API JavaScript

Assistant :
```js
const reply = await window.WarworldNova.assistant('Propose une mission coopérative.');
```

Décision tactique :
```js
const decision = await window.WarworldNova.decideTactical('npc-42', {
  health: 0.7,
  ammo: 0.6,
  enemyDistance: 18,
  enemyCount: 2,
  coverNearby: true,
  alliesNearby: 1,
  objectiveDistance: 40,
  isUnderFire: false
});
```

Diagnostic :
```js
window.WarworldNova.status();
```

## Étapes d'intégration restantes

1. Vérifier le chargement du bouton et l'authentification sur une prévisualisation.
2. Relier `decideTactical` aux décisions des PNJ du mode de jeu principal, en gardant les mouvements, collisions, tirs, dégâts et animations existants.
3. Relier les PNJ du mode Real World séparément ; ne pas supposer que leur boucle de jeu est la même.
4. Ajouter NOVA Director pour les missions et événements après validation des deux boucles PNJ.
5. Garder NOVA Guard en mode observation uniquement ; aucune sanction automatique ne doit être appliquée par le modèle.
6. Tester sur Android et ordinateur, puis publier seulement après validation.

## Limites et sécurité

- Le tunnel Cloudflare/Colab utilisé par NOVA est temporaire ; si le runtime s'arrête ou si l'adresse change, les appels distants échouent. La politique locale de secours maintient les décisions tactiques simples.
- Le modèle Kaggle initial apprend des règles synthétiques. Son score ne prouve pas une intelligence tactique réelle.
- Ne pas envoyer de mot de passe, adresse e-mail, jeton, identifiant personnel ou données privées de joueur dans les prompts.
- Ne jamais laisser une réponse libre de NOVA contrôler directement le moteur. Seules les actions de la liste autorisée peuvent être utilisées.
- Ne pas connecter le modèle à la boucle de rendu image par image.
- Aucun endpoint Render, aucune table Supabase et aucune fonction NOVA existante ne sont modifiés par cette branche.
- Aucune mise en production ni reconstruction APK n'est déclenchée ici.
