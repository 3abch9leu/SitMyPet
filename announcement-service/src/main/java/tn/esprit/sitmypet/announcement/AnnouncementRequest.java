package tn.esprit.sitmypet.announcement;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Le propriétaire n'est pas ici : il vient du jeton, jamais du formulaire. */
public record AnnouncementRequest(
        @NotNull Long animalId,
        @NotNull Announcement.TypeGarde typeGarde,
        @NotBlank @Size(max = 255) String adresse,
        @NotNull @FutureOrPresent LocalDate dateDebut,
        @NotNull LocalDate dateFin,
        @Min(1) @Max(10) Integer visitesParJour,
        @Size(max = 1000) String services,
        @NotNull @PositiveOrZero @Digits(integer = 6, fraction = 2) BigDecimal remunerationMin,
        @NotNull @PositiveOrZero @Digits(integer = 6, fraction = 2) BigDecimal remunerationMax,
        @Size(max = 10) List<@NotNull @Valid Slot> horaires) {

    void copyTo(Announcement a) {
        a.animalId = animalId;
        a.typeGarde = typeGarde;
        a.adresse = adresse;
        a.dateDebut = dateDebut;
        a.dateFin = dateFin;
        a.visitesParJour = visitesParJour;
        a.services = services;
        a.remunerationMin = remunerationMin;
        a.remunerationMax = remunerationMax;
        a.horaires.clear();
        if (horaires != null) {
            a.horaires.addAll(horaires);
        }
    }
}
