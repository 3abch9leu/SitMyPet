package tn.esprit.sitmypet.announcement;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.validation.constraints.NotNull;
import java.time.LocalTime;

/** Une visite ou une promenade, avec une heure de fin facultative. */
@Embeddable
public record Slot(@NotNull @Column(nullable = false) LocalTime heureDebut, LocalTime heureFin) {
}
