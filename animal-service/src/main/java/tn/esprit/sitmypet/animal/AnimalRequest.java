package tn.esprit.sitmypet.animal;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Le propriétaire n'est pas ici : il vient du jeton, jamais du formulaire. */
public record AnimalRequest(
        @NotBlank @Size(max = 80) String nom,
        @NotNull Animal.Espece espece,
        @Size(max = 80) String race,
        @PastOrPresent LocalDate dateNaissance,
        @Positive @Digits(integer = 3, fraction = 2) BigDecimal poids,
        @Size(max = 2000) String description,
        @NotNull Animal.Sexe sexe,
        boolean sterilise,
        boolean vaccine,
        boolean maladieContagieuse,
        boolean dossierMedical,
        boolean etatCritique) {

    void copyTo(Animal a) {
        a.nom = nom;
        a.espece = espece;
        a.race = race;
        a.dateNaissance = dateNaissance;
        a.poids = poids;
        a.description = description;
        a.sexe = sexe;
        a.sterilise = sterilise;
        a.vaccine = vaccine;
        a.maladieContagieuse = maladieContagieuse;
        a.dossierMedical = dossierMedical;
        a.etatCritique = etatCritique;
    }
}
