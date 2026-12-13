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

## Connexion aux personnages (branche de développement)

Le pont expose désormais `window.WarworldNova.tickTactical(actorId, state)`. Il renvoie immédiatement une décision en cache, puis actualise celle-ci en arrière-plan. Les appels distants sont espacés par acteur et limités globalement à environ un appel toutes les 1,6 seconde ; ils ne bloquent donc pas la boucle de rendu.

Trois points d'intégration sont ajoutés dans `public/index.html` :
- Ennemis des vagues : NOVA peut choisir de se mettre à couvert/reculer ou de contourner ; les types spéciaux, zombies et boss gardent leur logique existante.
- Allié compagnon : NOVA peut lui faire prendre de la distance ou contourner une menace ; le suivi du joueur et les tirs existants restent le comportement par défaut.
- Ennemis du mode Real World : NOVA peut modifier leur direction d'approche, de repli ou de contournement ; collisions, dégâts, respawn et animations restent gérés par le moteur actuel.

Le modèle ne commande jamais directement les positions, tirs, dégâts ou achats. Il ne renvoie qu'une action parmi la liste blanche ; le moteur existant exécute un ajustement limité.

## Étapes restantes avant publication

1. Vérifier la connexion de la fonction `nova-chat` sur une prévisualisation avec un compte WARWORLD connecté.
2. Vérifier que les secrets `NOVA_API_URL` et `NOVA_API_KEY` pointent vers une API NOVA disponible. La fonction Supabase existe et exige un JWT ; les secrets ne sont pas lisibles depuis le dépôt.
3. Tester les trois comportements sur navigateur et Android, notamment lorsque NOVA est hors ligne.
4. Ajouter NOVA Director pour les missions et événements après validation des boucles PNJ.
5. Garder NOVA Guard en mode observation uniquement ; aucune sanction automatique ne doit être appliquée par le modèle.
6. Fusionner et déployer seulement après validation.

## Limites et sécurité

- Le tunnel Cloudflare/Colab utilisé par NOVA est temporaire ; si le runtime s'arrête ou si l'adresse change, les appels distants échouent. La politique locale de secours maintient les décisions tactiques simples.
- Le modèle Kaggle initial apprend des règles synthétiques. Son score ne prouve pas une intelligence tactique réelle.
- Ne pas envoyer de mot de passe, adresse e-mail, jeton, identifiant personnel ou données privées de joueur dans les prompts.
- Ne jamais laisser une réponse libre de NOVA contrôler directement le moteur. Seules les actions de la liste autorisée peuvent être utilisées.
- Ne pas connecter le modèle à la boucle de rendu image par image.
- Aucun endpoint Render, aucune table Supabase et aucune fonction NOVA existante ne sont modifiés par cette branche.
- Aucune mise en production ni reconstruction APK n'est déclenchée ici.
