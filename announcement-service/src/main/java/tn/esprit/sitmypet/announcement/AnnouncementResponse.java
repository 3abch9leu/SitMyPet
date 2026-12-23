package tn.esprit.sitmypet.announcement;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** Contrat : id, ownerId, animalId, dateDebut, dateFin, prix et statut sont lus par les autres. prix = le maximum. */
public record AnnouncementResponse(Long id, Long ownerId, Long animalId, LocalDate dateDebut, LocalDate dateFin,
        BigDecimal prix, Announcement.Statut statut, BigDecimal remunerationMin, BigDecimal remunerationMax,
        Announcement.TypeGarde typeGarde, String adresse, Integer visitesParJour, String services,
        List<Slot> horaires, Instant dateCreation, String espece, Double latitude, Double longitude) {

    static AnnouncementResponse of(Announcement a) {
        return new AnnouncementResponse(a.id, a.ownerId, a.animalId, a.dateDebut, a.dateFin, a.remunerationMax,
                a.statut, a.remunerationMin, a.remunerationMax, a.typeGarde, a.adresse, a.visitesParJour, a.services,
                List.copyOf(a.horaires), a.dateCreation, a.espece, a.latitude, a.longitude);
    }
}
