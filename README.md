# SitMyPet

Prérequis : JDK 17, Maven et Node.js.

## Lancer
Une fois : `mvn package`. Puis un terminal par commande, depuis la racine :

    java -jar eureka-server/target/eureka-server-0.0.1-SNAPSHOT.jar
    java -jar api-gateway/target/api-gateway-0.0.1-SNAPSHOT.jar
    java -jar service-template/target/service-template-0.0.1-SNAPSHOT.jar --spring.profiles.active=h2

- Eureka : http://localhost:8761
- Exemple via la passerelle : http://localhost:8085/api/examples
- Swagger de l'exemple : http://localhost:8099/swagger-ui.html

Un service qui vient de démarrer peut répondre 503 via la passerelle pendant environ une minute.
Sans le profil `h2`, le service utilise MySQL avec les variables `DB_USER` et `DB_PASSWORD`.

## Site (Angular)
Une fois : `npm install` dans `frontend`. Puis `npm start` : http://localhost:4200

- Couleurs, boutons et titres partagés : `frontend/src/styles.css`. Les réutiliser dans chaque écran.
- Chacun remplace sa page provisoire (`pending(...)`) dans `frontend/src/app/app.routes.ts`.
- Les appels passent toujours par `API_URL`, donc par la passerelle.
- Tests : `npm test -- --watch=false`

## Créer son service
1. Copier `service-template` sous le nom du service (ex. `animal-service`), sans le dossier `target`.
2. Dans son `pom.xml`, changer `artifactId` ; dans le `pom.xml` racine, ajouter le `<module>`.
3. Dans `application.yml` et `application-h2.yml`, changer le nom, le port et la base (voir `docs/SitMyPet-equipe.pdf`).
4. Renommer le package et les classes `Example`, puis utiliser ses propres routes. La passerelle les connaît déjà.
5. Vérifier : `mvn -pl animal-service test`.
