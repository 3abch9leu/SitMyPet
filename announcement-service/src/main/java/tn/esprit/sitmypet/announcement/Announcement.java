package tn.esprit.sitmypet.announcement;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "announcements", indexes = {@Index(columnList = "ownerId"), @Index(columnList = "statut, dateDebut")})
class Announcement {

    enum TypeGarde { CHEZ_PROPRIETAIRE, EN_CHENIL }

    enum Statut { OUVERTE, POURVUE, ANNULEE }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    /** Numéro d'un utilisateur de user-service. */
    @Column(nullable = false)
    Long ownerId;
    /** Numéro d'un animal de animal-service. */
    @Column(nullable = false)
    Long animalId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    TypeGarde typeGarde;
    @Column(nullable = false)
    String adresse;
    /** Copie de l'espèce, pour chercher sans interroger animal-service à chaque fois. */
    // shortcut: pas mise à jour si le propriétaire corrige l'espèce ensuite ; publier un événement si ça arrive.
    String espece;
    /** Zone approximative (environ 1 km), null si l'adresse n'a pas été trouvée. */
    Double latitude;
    Double longitude;
    @Column(nullable = false)
    LocalDate dateDebut;
    @Column(nullable = false)
    LocalDate dateFin;
    Integer visitesParJour;
    @Column(length = 1000)
    String services;
    @Column(nullable = false, precision = 8, scale = 2)
    BigDecimal remunerationMin;
    @Column(nullable = false, precision = 8, scale = 2)
    BigDecimal remunerationMax;
    @ElementCollection
    @CollectionTable(name = "slots", joinColumns = @JoinColumn(name = "announcement_id"))
    @OrderColumn(name = "ordre")
    List<Slot> horaires = new ArrayList<>();
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    Statut statut = Statut.OUVERTE;
    @Column(nullable = false)
    Instant dateCreation = Instant.now();
}
