package tn.esprit.sitmypet.announcement;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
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

    private final Geocoder geocoder;

    AnnouncementService(AnnouncementRepository announcements, AnimalClient animals, Geocoder geocoder) {
        this.announcements = announcements;
        this.animals = animals;
        this.geocoder = geocoder;
    }

    /** Liste publique avec recherche, tri et pages. tri : date (par défaut), prix ou prix_desc. */
    @Transactional(readOnly = true)
    public Page<AnnouncementResponse> search(String espece, String ville, LocalDate du, LocalDate au,
            BigDecimal prixMax, String tri, int page, int taille) {
        Sort sort = switch (tri) {
            case "date" -> Sort.by("dateDebut");
            case "prix" -> Sort.by("remunerationMax");
            case "prix_desc" -> Sort.by(Sort.Direction.DESC, "remunerationMax");
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tri inconnu : " + tri);
        };
        var pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(taille, 1), 100), sort.and(Sort.by("id")));
        return announcements.search(LocalDate.now(), blankToNull(espece), blankToNull(ville), du, au, prixMax, pageable)
                .map(AnnouncementResponse::of);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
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
        var announcement = new Announcement();
        announcement.ownerId = userId;
        announcement.espece = checkAnimal(request.animalId(), userId);
        request.copyTo(announcement);
        locate(announcement);
        return AnnouncementResponse.of(announcements.save(announcement));
    }

    public AnnouncementResponse update(Long id, AnnouncementRequest request, Long userId, String role) {
        Announcement announcement = findOwned(id, userId, role);
        if (announcement.statut != Statut.OUVERTE) {
            throw closed();
        }
        check(request);
        if (!announcement.animalId.equals(request.animalId()) || announcement.espece == null) {
            announcement.espece = checkAnimal(request.animalId(), announcement.ownerId);
        }
        boolean moved = !announcement.adresse.equals(request.adresse()) || announcement.latitude == null;
        request.copyTo(announcement);
        if (moved) {
            locate(announcement);
        }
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

    /** Vérifie le propriétaire de l'animal et rend son espèce. */
    private String checkAnimal(Long animalId, Long ownerId) {
        var animal = animals.get(animalId);
        if (!ownerId.equals(animal.ownerId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cet animal ne vous appartient pas");
        }
        return animal.espece();
    }

    private void locate(Announcement a) {
        var position = geocoder.find(a.adresse);
        a.latitude = position.map(Geocoder.Position::latitude).orElse(null);
        a.longitude = position.map(Geocoder.Position::longitude).orElse(null);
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
