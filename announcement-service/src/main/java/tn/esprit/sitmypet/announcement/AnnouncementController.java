package tn.esprit.sitmypet.announcement;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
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

    @GetMapping
    public List<AnnouncementResponse> open() {
        return service.open();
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
