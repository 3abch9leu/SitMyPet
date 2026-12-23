package tn.esprit.sitmypet.announcement;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.sitmypet.announcement.Announcement.Statut;

/** X-User-Id et X-User-Role sont ajoutés par la passerelle après vérification du jeton. */
@RestController
@RequestMapping("/api/announcements")
public class AnnouncementController {
    private static final String ID = "X-User-Id";
    private static final String ROLE = "X-User-Role";

    private final AnnouncementService service;

    AnnouncementController(AnnouncementService service) {
        this.service = service;
    }

    /** Recherche publique. Tous les critères sont facultatifs ; X-Total-Count donne le nombre de résultats. */
    @GetMapping
    public ResponseEntity<List<AnnouncementResponse>> search(@RequestParam(required = false) String espece,
            @RequestParam(required = false) String ville, @RequestParam(required = false) LocalDate du,
            @RequestParam(required = false) LocalDate au, @RequestParam(required = false) BigDecimal prixMax,
            @RequestParam(defaultValue = "date") String tri, @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "100") int taille) {
        var result = service.search(espece, ville, du, au, prixMax, tri, page, taille);
        return ResponseEntity.ok().header("X-Total-Count", String.valueOf(result.getTotalElements()))
                .body(result.getContent());
    }

    /** Mes annonces (toutes pour un administrateur). */
    @GetMapping("/manage")
    public List<AnnouncementResponse> manageable(@RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        return service.manageable(userId, role);
    }

    @GetMapping("/{id}")
    public AnnouncementResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AnnouncementResponse create(@Valid @RequestBody AnnouncementRequest request,
            @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        return service.create(request, userId, role);
    }

    @PutMapping("/{id}")
    public AnnouncementResponse update(@PathVariable Long id, @Valid @RequestBody AnnouncementRequest request,
            @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        return service.update(id, request, userId, role);
    }

    /** Annule l'annonce. */
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cancel(@PathVariable Long id, @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        service.close(id, Statut.ANNULEE, userId, role);
    }

    /** Pour booking-service, quand le propriétaire accepte un gardien : transmettre X-User-Id et X-User-Role. */
    @PutMapping("/{id}/filled")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void filled(@PathVariable Long id, @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        service.close(id, Statut.POURVUE, userId, role);
    }
}
