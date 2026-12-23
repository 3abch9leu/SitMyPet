# SitMyPet

Prérequis : JDK 17, Maven et Node.js.

## Tout lancer avec Docker
Il faut seulement Docker Desktop. Copier `.env.example` en `.env`, remplir `JWT_SECRET` et `DB_PASSWORD`, puis :

    docker compose up --build

Site : http://localhost:4200. Le premier lancement est long. `docker compose down` arrête tout et garde les données MySQL.
Pour ajouter son service : copier le bloc `service-template` de `compose.yaml`, changer le nom, `MODULE` et `PORT`.

## Lancer sans Docker
Une fois : copier `.env.example` en `.env`, y mettre un `JWT_SECRET` (commande dans le fichier), puis `mvn package`. Puis un terminal par commande, depuis la racine :

    java -jar config-server/target/config-server-0.0.1-SNAPSHOT.jar
    java -jar eureka-server/target/eureka-server-0.0.1-SNAPSHOT.jar
    java -jar api-gateway/target/api-gateway-0.0.1-SNAPSHOT.jar
    java -jar service-template/target/service-template-0.0.1-SNAPSHOT.jar --spring.profiles.active=h2

- Eureka : http://localhost:8761
- Configuration reçue par un service : http://localhost:8888/animal-service/default
- Swagger de tous les services : http://localhost:8085/swagger-ui.html
- Exemple via la passerelle (jeton obligatoire, voir Sécurité) : http://localhost:8085/api/examples

Un service qui vient de démarrer peut répondre 503 via la passerelle pendant environ une minute.
Sans le profil `h2`, le service utilise MySQL avec `DB_USER` et `DB_PASSWORD`, lus dans `.env`.

## Configuration partagée (config-server, 8888)
- `config-repo/application.yml` est envoyé à tous les services, `config-repo/<nom-du-service>.yml` à un seul. Ces valeurs passent avant celles du service.
- Jamais de mot de passe dans `config-repo` : utiliser une variable comme `${DB_PASSWORD}`.
- Vérifier : `/actuator/info` du service affiche `reçue de config-server`.
- Valeur modifiée : `curl.exe -X POST http://localhost:<port>/actuator/refresh`. Les beans déjà créés (port, base, Eureka) et les valeurs supprimées demandent un redémarrage.
- Sans config-server, un service démarre quand même avec son propre `application.yml`. S'il arrive après, redémarrer le service.

Service créé avant config-server : reprendre de `service-template` la dépendance `spring-cloud-starter-config` et le bloc `spring.config.import`.

## Sécurité (JWT)
La passerelle vérifie le jeton `Authorization: Bearer ...` : 401 sans jeton valide, 403 si le rôle ne suffit pas.

- Sans compte : `/api/auth/**`, et en lecture `/api/announcements/**`, `/api/articles/**`, `/api/animals/{id}` et ses photos (sauf `/api/announcements/manage`).
- Admins seulement : `/api/dashboard/**`. Tout le reste : être connecté.
- **Dans son service** : lire `@RequestHeader("X-User-Id")` et `@RequestHeader("X-User-Role")`, ajoutés par la passerelle après vérification. Chaque service vérifie lui-même qu'un utilisateur ne modifie que ses propres données.
- **user-service (Mehdi)** crée le jeton : HS256 avec le même `JWT_SECRET`, `sub` = id, `role` = OWNER, SITTER, ADMIN ou SUPER_ADMIN, et `exp` obligatoire.
- En attendant, jeton de test d'une heure : `node --env-file=.env scripts/jeton.mjs 1 OWNER`. Le coller dans « Authorize » du Swagger.

Un appel direct au port d'un service ne passe pas par ces contrôles : en déploiement, n'exposer que la passerelle.

## Appeler un autre service (OpenFeign)
Modèle à copier : `AnimalClient` dans `service-template`. Essai : `/api/examples/animal/1`.

- `@FeignClient(name = "animal-service")` : le service est trouvé par son nom dans Eureka.
- Délais : 1 s pour se connecter, 2 s pour répondre.
- En panne : réponse de repli. Après 5 appels dont au moins la moitié en échec, le circuit s'ouvre et le service n'est plus appelé pendant 10 s, puis un nouvel essai est fait.
- Un 404 reste un 404 : ce n'est pas une panne.
- Le repli convient aux lectures. Pour une écriture (réservation, paiement), renvoyer une erreur, jamais un faux succès.

Supprimer `AnimalClient`, son test et la route d'exemple si son service n'appelle personne.

## Animaux et annonces (Aziz)
- `animal-service` (8082) : `/api/animals`, et ses photos en `POST /api/animals/{id}/photos` (champ `photo`).
- `announcement-service` (8084) : `/api/announcements` (ouvertes, pour tous), `/api/announcements/manage` (les siennes, ou toutes pour un admin). Il vérifie dans `animal-service` que l'animal appartient bien au propriétaire ; s'il ne répond pas, la publication est refusée (503).
- **Recherche** : `GET /api/announcements?espece=chien&ville=Ariana&du=2027-01-01&au=2027-01-31&prixMax=60&tri=prix&page=0&taille=12` (tout est facultatif ; `tri` : `date`, `prix`, `prix_desc`). La réponse reste une liste ; `X-Total-Count` donne le total.
- **Carte (API externe)** : à la publication, l'adresse est envoyée à OpenStreetMap (Nominatim), qui rend une position arrondie à environ 1 km. S'il ne répond pas, ou s'il ne trouve qu'un gouvernorat entier, l'annonce est publiée sans carte : écrire un quartier (ex. « El Manar 2, Tunis »). `GEOCODING_URL=` (vide) la désactive.
- **Pour booking-service (Amen)** : quand un gardien est accepté, appeler `PUT /api/announcements/{id}/filled` en transmettant `X-User-Id` et `X-User-Role`. 409 : l'annonce n'est plus ouverte, ne pas créer la garde.
- **Dashboard (Ines)** : `GET /api/animals` et `GET /api/announcements/manage` avec un rôle admin renvoient tout.

## Plusieurs instances
Lancer une deuxième copie : ajouter `--server.port=8098` à la commande du service. La passerelle répartit en Round Robin, et au hasard pour `service-template` (`RandomLoadBalancing`). Si une copie s'arrête, les lectures passent à l'autre.

## Site (Angular)
Une fois : `npm install` dans `frontend`. Puis `npm start` : http://localhost:4200

- Couleurs, boutons et titres partagés : `frontend/src/styles.css`. Les réutiliser dans chaque écran.
- Chacun remplace sa page provisoire (`pending(...)`) dans `frontend/src/app/app.routes.ts`.
- Les appels passent toujours par `API_URL`, donc par la passerelle.
- Styles de page déjà prêts : `page-head`, `page`, `cards`, `sheet` (formulaire), `error`. Modèle : `frontend/src/app/animals`.
- Le jeton est ajouté tout seul aux appels (`core/session.ts`). Page réservée aux connectés : `canActivate: [connected]`.
- **Page Connexion (Mehdi)** : remplacer `pending/test-login.ts` ; après la connexion, appeler `session.open(jeton)`. En attendant, elle accepte un jeton de test.
- Tests : `npm test -- --watch=false`

## Créer son service
1. Copier `service-template` sous le nom du service (ex. `animal-service`), sans le dossier `target`.
2. Dans son `pom.xml`, changer `artifactId` ; dans le `pom.xml` racine, ajouter le `<module>`.
3. Dans `application.yml` et `application-h2.yml`, changer le nom, le port et la base (voir `docs/SitMyPet-equipe.pdf`).
4. Renommer le package et les classes `Example`, puis utiliser ses propres routes. La passerelle les connaît déjà.
5. Vérifier : `mvn -pl animal-service test`.
