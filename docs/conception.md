# SitMyPet : besoins, classes et bases de données

**Proposition à valider ensemble avant de coder.** Elle part de nos diapos (besoins, cas d'utilisation, classes, maquettes) et des contrats de `SitMyPet-equipe.pdf`. Les écarts avec les diapos sont en partie 5.

## 1. Besoins fonctionnels

Le super admin a aussi tous les droits de l'admin. « À ajouter » : le cas manque dans notre diagramme.

| N° | Besoin | Acteur | Cas d'utilisation | Service | Membre |
|---|---|---|---|---|---|
| BF01 | S'inscrire comme propriétaire ou gardien | Utilisateur | s'inscrire | user | Mehdi |
| BF02 | Se connecter et se déconnecter | Tous | s'authentifier | user | Mehdi |
| BF03 | Gérer son profil | Tous | gérer son profil | user | Mehdi |
| BF04 | Consulter les articles | Utilisateur | consulter les articles | article | Ines |
| BF05 | Envoyer et recevoir des messages | Propriétaire, gardien | envoyer et recevoir des messages | messaging | Med |
| BF06 | Recevoir et lire ses notifications | Utilisateur | **à ajouter** | notification | Med |
| BF07 | Gérer ses animaux et leurs photos | Propriétaire | gérer les animaux | animal | Aziz |
| BF08 | Publier, modifier et annuler ses annonces | Propriétaire | gérer ses annonces de recherche de garde | announcement | Aziz |
| BF09 | Rechercher un gardien et consulter son profil | Propriétaire | rechercher des gardiens | user | Mehdi |
| BF10 | Accepter ou refuser une postulation | Propriétaire | **à ajouter** | booking | Amen |
| BF11 | Payer une garde (paiement simulé) | Propriétaire | **à ajouter** | payment | Nour |
| BF12 | Rechercher une annonce par animal, dates et prix | Gardien | **à ajouter** | announcement | Aziz |
| BF13 | Postuler à une annonce ou retirer sa postulation | Gardien | postuler à des annonces de recherche de garde | booking | Amen |
| BF14 | Suivre ses gardes en cours | Gardien | gérer ses gardes en cours | booking | Amen |
| BF15 | Déposer et suivre une réclamation (à valider) | Propriétaire, gardien | **à ajouter** | booking | Amen |
| BF16 | Gérer les propriétaires | Admin | gérer les propriétaires | user | Mehdi |
| BF17 | Gérer les gardiens et vérifier leur profil | Admin | gérer les gardiens | user | Mehdi |
| BF18 | Gérer tous les animaux | Admin | gérer les animaux | animal | Aziz |
| BF19 | Gérer toutes les annonces | Admin | gérer les recherches de garde | announcement | Aziz |
| BF20 | Gérer les postulations | Admin | gérer les postulations | booking | Amen |
| BF21 | Rédiger, publier et supprimer les articles | Admin | gérer les articles | article | Ines |
| BF22 | Suivre et rembourser les paiements | Admin | **à ajouter** | payment | Nour |
| BF23 | Traiter les réclamations (à valider) | Admin | **à ajouter** | booking | Amen |
| BF24 | Consulter le tableau de bord | Admin | **à ajouter** | dashboard | Ines |
| BF25 | Gérer les administrateurs | Super admin | gérer les administrateurs | user | Mehdi |

## 2. Règles communes aux bases

- **Une base par service.** Personne ne lit ni ne modifie la base d'un autre.
- **FK** = clé étrangère, seulement dans la même base. **réf.** = simple numéro d'un objet d'un autre service : pas de `@ManyToOne`, un champ `Long`.
- Avant d'enregistrer une réf., vérifier par OpenFeign qu'elle existe. À la lecture, prévoir que l'objet a pu être supprimé.
- `owner_id`, `auteur_id`, `sender_id` et le `sitter_id` d'une postulation viennent du JWT, jamais du formulaire.
- Tables et colonnes en `snake_case` ; en Java et en JSON, `camelCase` : `date_debut` devient `dateDebut`.
- Tout est obligatoire sauf « optionnel ». Ajouter un index sur les réf. ; enums avec `@Enumerated(EnumType.STRING)`.
- `8,2` à côté d'un `decimal` veut dire `decimal(8,2)`.
- Hibernate crée les tables à partir des entités : pas de script SQL à lancer.

## 3. Classes réparties par service

Trait plein : relation dans la même base. Pointillé : simple numéro, vérifié par un appel OpenFeign. Pour rester lisible, les liens vers `User` ne sont pas tous dessinés ; ils sont dans la partie 4.

```mermaid
classDiagram
direction TB
namespace user_service {
  class User
  class SitterProfile
  class Address
}
namespace animal_service {
  class Animal
  class AnimalPhoto
}
namespace article_service {
  class Article
}
namespace announcement_service {
  class Announcement
  class Slot
}
namespace booking_service {
  class Application
  class Booking
  class Complaint
}
namespace payment_service {
  class Payment
}
namespace messaging_service {
  class Conversation
  class Message
}
namespace notification_service {
  class Notification
}
User "1" *-- "0..1" SitterProfile
SitterProfile "1" *-- "1..*" Address
Animal "1" *-- "0..*" AnimalPhoto
Announcement "1" *-- "0..*" Slot
Application "1" -- "0..1" Booking
Booking "0..1" -- "0..*" Complaint
Conversation "1" *-- "0..*" Message
Animal ..> User : ownerId
Article ..> User : auteurId
Announcement ..> Animal : animalId
Application ..> Announcement : announcementId
Application ..> User : sitterId
Payment ..> Booking : bookingId
Conversation ..> Application : applicationId
Notification ..> User : userId
```

## 4. Tables de chaque service

### user-service (Mehdi) : `user_db`

```mermaid
erDiagram
  users ||--o| sitter_profiles : "profil gardien"
  sitter_profiles ||--o{ addresses : "adresses"
  users {
    bigint id PK
    varchar nom
    varchar prenom
    varchar email UK
    varchar mot_de_passe "haché BCrypt"
    varchar telephone "optionnel"
    enum genre "optionnel"
    varchar photo_url "optionnel"
    enum role
    boolean actif
    datetime date_inscription
  }
  sitter_profiles {
    bigint user_id PK, FK
    date date_naissance
    text experience "optionnel"
    text qualites "optionnel"
    text competences "optionnel"
    varchar acaced "optionnel"
    enum statut_verification
  }
  addresses {
    bigint id PK
    bigint sitter_id FK
    varchar type
    varchar rue
    varchar ville
    varchar code_postal
  }
```

- `role` : OWNER, SITTER, ADMIN, SUPER_ADMIN (les valeurs du JWT).
- `genre` : HOMME, FEMME. `statut_verification` : EN_ATTENTE, VERIFIE, REFUSE.
- L'héritage du diagramme devient la colonne `role`, plus `sitter_profiles` pour ce qui est propre au gardien.
- `mot_de_passe` ne sort jamais de l'API. Une inscription publique ne peut créer que OWNER ou SITTER.

### animal-service (Aziz) : `animal_db`

```mermaid
erDiagram
  animals ||--o{ animal_photos : "photos"
  animals {
    bigint id PK
    bigint owner_id "réf. user-service"
    varchar nom
    enum espece
    varchar race "optionnel"
    date date_naissance "optionnel"
    decimal poids "kg, 5,2, optionnel"
    text description "optionnel"
    enum sexe
    boolean sterilise
    boolean vaccine
    boolean maladie_contagieuse
    boolean dossier_medical
    boolean etat_critique
  }
  animal_photos {
    bigint id PK
    bigint animal_id FK
    varchar content_type
    longblob data
  }
```

- `espece` : chat, chien, tortue, lapin, oiseau, poisson, souris, en minuscules comme le site les attend.
- `sexe` : MALE, FEMELLE.
- Photos JPEG, PNG ou WebP, 5 Mo et 6 par animal au maximum ; la première est la principale. Lues sur `/api/animals/{id}/photos/{photo}`.
- Supprimer un animal supprime ses photos.

### article-service (Ines) : `article_db`

```mermaid
erDiagram
  articles {
    bigint id PK
    bigint auteur_id "réf. user-service"
    varchar titre
    text contenu
    varchar image_url "optionnel"
    boolean publie
    datetime date_publication "optionnel"
  }
```

- Seuls les articles publiés sont visibles hors administration.

### announcement-service (Aziz) : `announcement_db`

```mermaid
erDiagram
  announcements ||--o{ slots : "horaires"
  announcements {
    bigint id PK
    bigint owner_id "réf. user-service"
    bigint animal_id "réf. animal-service"
    enum type_garde
    varchar adresse
    varchar espece "copie de l animal, pour chercher"
    double latitude "optionnel, zone d environ 1 km"
    double longitude "optionnel"
    date date_debut
    date date_fin
    int visites_par_jour "optionnel"
    varchar services "optionnel"
    decimal remuneration_min "8,2"
    decimal remuneration_max "8,2"
    enum statut
    datetime date_creation
  }
  slots {
    bigint announcement_id PK, FK
    int ordre PK
    time heure_debut
    time heure_fin "optionnel"
  }
```

- `type_garde` : CHEZ_PROPRIETAIRE, EN_CHENIL. `statut` : OUVERTE, POURVUE, ANNULEE.
- Le champ `prix` du contrat = `remuneration_max`. L'API peut renvoyer aussi le minimum.
- `date_fin` ≥ `date_debut` et `remuneration_max` ≥ `remuneration_min` ≥ 0.
- La liste publique ne renvoie que les annonces OUVERTE qui n'ont pas encore commencé.
- Supprimer une annonce la passe en ANNULEE : une postulation peut y faire référence.
- Quand une postulation est acceptée, `booking-service` appelle `PUT /api/announcements/{id}/filled` (POURVUE). 409 si elle n'est plus ouverte.

### booking-service (Amen) : `booking_db`

```mermaid
erDiagram
  applications ||--o| bookings : "devient"
  bookings |o--o{ complaints : "concerne"
  applications {
    bigint id PK
    bigint announcement_id "réf. announcement-service"
    bigint sitter_id "réf. user-service"
    text message "optionnel"
    enum statut
    datetime date_creation
  }
  bookings {
    bigint id PK
    bigint application_id FK, UK
    bigint owner_id "réf. user-service"
    date date_debut
    date date_fin
    decimal prix "convenu, 8,2"
    enum statut
  }
  complaints {
    bigint id PK
    bigint auteur_id "réf. user-service"
    bigint booking_id FK "optionnel"
    varchar sujet
    text description
    enum priorite
    enum statut
    datetime date_creation
  }
```

- `applications` = les postulations. Unique : (`announcement_id`, `sitter_id`), un gardien postule une seule fois par annonce.
- Statut d'une postulation : EN_ATTENTE, ACCEPTEE, REFUSEE, RETIREE. D'une garde : PREVUE, EN_COURS, TERMINEE, ANNULEE.
- Accepter une postulation crée la garde et refuse les autres. Dates et prix sont copiés : modifier l'annonce ensuite ne change pas une garde conclue.
- `complaints` (réclamations) **est à valider** : `priorite` BASSE, NORMALE, HAUTE ; `statut` EN_ATTENTE, RESOLUE. La route `/api/complaints/**` n'existe pas encore dans la passerelle.

### payment-service (Nour) : `payment_db`

```mermaid
erDiagram
  payments {
    bigint id PK
    bigint booking_id UK "réf. booking-service"
    bigint owner_id "réf. user-service, payeur"
    bigint sitter_id "réf. user-service, bénéficiaire"
    decimal montant "8,2"
    enum statut
    datetime date_creation
    datetime date_paiement "optionnel"
  }
```

- `statut` : EN_ATTENTE, PAYE, ECHOUE, REMBOURSE.
- Un seul paiement par garde (`booking_id` unique) : un double clic ne paie pas deux fois.
- Paiement simulé : ne jamais demander ni enregistrer un numéro de carte.

### dashboard-service (Ines) : aucune base

- Il ne possède aucune donnée : il interroge les autres services avec OpenFeign et calcule les chiffres.
- Si un service ne répond pas, afficher « indisponible » pour ce chiffre, pas 0.

### messaging-service (Med) : `messaging_db`

```mermaid
erDiagram
  conversations ||--o{ messages : "contient"
  conversations {
    bigint id PK
    bigint application_id UK "réf. booking-service"
    bigint owner_id "réf. user-service"
    bigint sitter_id "réf. user-service"
    datetime date_creation
  }
  messages {
    bigint id PK
    bigint conversation_id FK
    bigint sender_id "réf. user-service"
    enum type
    text contenu "optionnel"
    varchar url "optionnel"
    boolean lu
    datetime date_envoi
  }
```

- `type` : TEXTE (avec `contenu`) ou IMAGE (avec `url`).
- Une conversation par postulation. Seuls son propriétaire et son gardien peuvent la lire.

### notification-service (Med) : `notification_db`

```mermaid
erDiagram
  notifications {
    bigint id PK
    bigint user_id "réf. user-service"
    varchar message
    boolean lu
    datetime date_creation
  }
```

- Créée par les autres services avec `POST /api/notifications` {userId, message}.

## 5. Écarts avec nos diapos

**Corrigé ici, à reporter dans les diapos**

| Diapo | Problème | Correction |
|---|---|---|
| 13, cas d'utilisation | 8 besoins de la partie 1 n'y sont pas, dont les paiements et le tableau de bord, pourtant cités diapo 10 | Ajouter les cas marqués « à ajouter » |
| 13, cas d'utilisation | « S'inscrire » inclut « s'authentifier » : impossible, on n'a pas encore de compte | Retirer ce lien |
| 14, classes | Les classes sont liées comme dans une seule application | Utiliser le diagramme de la partie 3 |
| 14, classes | Article, paiement, notification, garde et réclamation n'y sont pas | Ajoutés |
| 14, classes | `Sterilized` est une valeur du sexe : un mâle stérilisé est impossible à décrire | Colonne `sterilise` séparée |
| 14, classes | `Pet`, `Postulation` mais routes `/animals`, `/applications` | `Animal`, `Application` dans le code |
| 14, classes | Table `Role` avec `Guard_name`, alors que chaque utilisateur a un seul rôle | Colonne `role` |
| 14, classes | Horaires en `date`, code postal en `int`, montants en `double` | `time`, `varchar`, `decimal` |
| 16, architecture | Trois bases dessinées | Une base par service, huit au total : le tableau de bord n'en a pas |

**À décider ensemble**

1. **Réclamations** : dans les maquettes, dans aucun service. Proposition du groupe : `booking-service` (Amen), écran admin par Ines.
2. **PetBotMessage** (chatbot) : dans le diagramme de classes, mais dans aucun besoin. Proposition : le retirer.
3. **Événements** : dans le menu admin des maquettes seulement. Proposition : les retirer.
4. **Type de garde** : la deuxième valeur est coupée dans le diagramme ; « En chenil » vient des maquettes. À confirmer.
5. **Prix** : les diapos ont un minimum et un maximum, le contrat un seul `prix`. Proposition : `prix` = le maximum.
6. **ACACED** est un certificat français : le garder ou le remplacer par un justificatif local ?
7. **Transaction, Refund** (paiements) et **Category** (articles) : dans la nouvelle répartition, pas dans les tables. En a-t-on besoin ?
8. **Messagerie WebSocket** : demande une route et un contrôle du jeton dans la passerelle. Commencer par des messages simples.
