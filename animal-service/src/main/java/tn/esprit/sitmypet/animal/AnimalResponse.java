package tn.esprit.sitmypet.animal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Contrat : id, ownerId, nom et espece sont lus par les autres services. photos : /api/animals/{id}/photos/{photo}. */
public record AnimalResponse(Long id, Long ownerId, String nom, Animal.Espece espece, String race,
        LocalDate dateNaissance, BigDecimal poids, String description, Animal.Sexe sexe, boolean sterilise,
        boolean vaccine, boolean maladieContagieuse, boolean dossierMedical, boolean etatCritique, List<Long> photos) {

    static AnimalResponse of(Animal a, List<Long> photos) {
        return new AnimalResponse(a.id, a.ownerId, a.nom, a.espece, a.race, a.dateNaissance, a.poids, a.description,
                a.sexe, a.sterilise, a.vaccine, a.maladieContagieuse, a.dossierMedical, a.etatCritique, photos);
    }
}
