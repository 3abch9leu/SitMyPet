package tn.esprit.sitmypet.animal;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "animals", indexes = @Index(columnList = "ownerId"))
class Animal {

    /** En minuscules : ce sont les valeurs échangées avec le site. */
    enum Espece { chat, chien, tortue, lapin, oiseau, poisson, souris }

    enum Sexe { MALE, FEMELLE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    /** Numéro d'un utilisateur de user-service. */
    @Column(nullable = false)
    Long ownerId;
    @Column(nullable = false, length = 80)
    String nom;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Espece espece;
    @Column(length = 80)
    String race;
    LocalDate dateNaissance;
    @Column(precision = 5, scale = 2)
    BigDecimal poids;
    @Column(length = 2000)
    String description;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Sexe sexe;
    boolean sterilise;
    boolean vaccine;
    boolean maladieContagieuse;
    boolean dossierMedical;
    boolean etatCritique;
}
