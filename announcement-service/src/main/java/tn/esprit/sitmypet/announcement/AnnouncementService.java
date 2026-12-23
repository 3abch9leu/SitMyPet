package tn.esprit.sitmypet.announcement;

import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.sitmypet.announcement.Announcement.Statut;

@Service
@Transactional
public class AnnouncementService {
    private final AnnouncementRepository announcements;
    private final AnimalClient animals;

    AnnouncementService(AnnouncementRepository announcements, AnimalClient animals) {
        this.announcements = announcements;
        this.animals = animals;
    }

    /** Liste publique : ouvertes et pas encore commencées. */
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> open() {
        return announcements.findByStatutAndDateDebutGreaterThanEqualOrderByDateDebut(Statut.OUVERTE, LocalDate.now())
                .stream().map(AnnouncementResponse::of).toList();
    }

    /** Ses annonces, ou toutes pour un administrateur, quel que soit le statut. */
    @Transactional(readOnly = true)
    public List<AnnouncementResponse> manageable(Long userId, String role) {
        var list = isAdmin(role) ? announcements.findAll() : announcements.findByOwnerIdOrderByIdDesc(userId);
        return list.stream().map(AnnouncementResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public AnnouncementResponse get(Long id) {
        return AnnouncementResponse.of(find(id));
    }

    public AnnouncementResponse create(AnnouncementRequest request, Long userId, String role) {
        if (!"OWNER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul un propriétaire peut publier une annonce");
        }
        check(request);
        checkAnimal(request.animalId(), userId);
        var announcement = new Announcement();
        announcement.ownerId = userId;
        request.copyTo(announcement);
        return AnnouncementResponse.of(announcements.save(announcement));
    }

    public AnnouncementResponse update(Long id, AnnouncementRequest request, Long userId, String role) {
        Announcement announcement = findOwned(id, userId, role);
        if (announcement.statut != Statut.OUVERTE) {
            throw closed();
        }
        check(request);
        if (!announcement.animalId.equals(request.animalId())) {
            checkAnimal(request.animalId(), announcement.ownerId);
        }
        request.copyTo(announcement);
        return AnnouncementResponse.of(announcement);
    }

    /** ANNULEE (l'annonce reste en base, une postulation peut y faire référence) ou POURVUE (gardien accepté). */
    public void close(Long id, Statut next, Long userId, String role) {
        findOwned(id, userId, role);
        if (announcements.close(id, next) == 0) {
            throw closed();
        }
    }

    private void check(AnnouncementRequest r) {
        if (r.dateFin().isBefore(r.dateDebut())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La date de fin est avant la date de début");
        }
        if (r.remunerationMax().compareTo(r.remunerationMin()) < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le prix maximum est inférieur au minimum");
        }
    }

    private void checkAnimal(Long animalId, Long ownerId) {
        if (!ownerId.equals(animals.get(animalId).ownerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cet animal ne vous appartient pas");
        }
    }

    private Announcement find(Long id) {
        return announcements.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Annonce introuvable : " + id));
    }

    private Announcement findOwned(Long id, Long userId, String role) {
        Announcement announcement = find(id);
        if (!announcement.ownerId.equals(userId) && !isAdmin(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cette annonce ne vous appartient pas");
        }
        return announcement;
    }

    private static ResponseStatusException closed() {
        return new ResponseStatusException(HttpStatus.CONFLICT, "Cette annonce n'est plus ouverte");
    }

    private static boolean isAdmin(String role) {
        return "ADMIN".equals(role) || "SUPER_ADMIN".equals(role);
    }
}
