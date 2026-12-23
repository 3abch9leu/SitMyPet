package tn.esprit.sitmypet.animal;

import static java.util.stream.Collectors.*;

import java.io.IOException;
import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional
public class AnimalService {
    static final int MAX_PHOTOS = 6;
    private static final Set<String> IMAGES = Set.of("image/jpeg", "image/png", "image/webp");

    private final AnimalRepository animals;
    private final AnimalPhotoRepository photos;

    AnimalService(AnimalRepository animals, AnimalPhotoRepository photos) {
        this.animals = animals;
        this.photos = photos;
    }

    /** Ses animaux, ou tous pour un administrateur. */
    @Transactional(readOnly = true)
    public List<AnimalResponse> list(Long userId, String role) {
        List<Animal> list = isAdmin(role) ? animals.findAll() : animals.findByOwnerId(userId);
        var photoIds = photos.refs(list.stream().map(a -> a.id).toList()).stream()
                .collect(groupingBy(r -> r.animalId(), mapping(r -> r.photoId(), toList())));
        return list.stream().map(a -> AnimalResponse.of(a, photoIds.getOrDefault(a.id, List.of()))).toList();
    }

    @Transactional(readOnly = true)
    public AnimalResponse get(Long id) {
        return response(find(id));
    }

    public AnimalResponse create(AnimalRequest request, Long userId, String role) {
        if (!"OWNER".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul un propriétaire peut ajouter un animal");
        }
        var animal = new Animal();
        animal.ownerId = userId;
        request.copyTo(animal);
        return response(animals.save(animal));
    }

    public AnimalResponse update(Long id, AnimalRequest request, Long userId, String role) {
        Animal animal = findOwned(id, userId, role);
        request.copyTo(animal);
        return response(animal);
    }

    public void delete(Long id, Long userId, String role) {
        Animal animal = findOwned(id, userId, role);
        photos.deleteAllOf(id);
        animals.delete(animal);
    }

    public AnimalResponse addPhoto(Long id, MultipartFile file, Long userId, String role) throws IOException {
        Animal animal = findOwned(id, userId, role);
        if (file.isEmpty() || !IMAGES.contains(String.valueOf(file.getContentType()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Photo attendue : JPEG, PNG ou WebP");
        }
        if (photos.countByAnimalId(id) >= MAX_PHOTOS) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, MAX_PHOTOS + " photos au maximum par animal");
        }
        var photo = new AnimalPhoto();
        photo.animal = animal;
        photo.contentType = file.getContentType();
        photo.data = file.getBytes();
        photos.save(photo);
        return response(animal);
    }

    @Transactional(readOnly = true)
    public AnimalPhoto photo(Long id, Long photoId) {
        return photos.findByIdAndAnimalId(photoId, id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Photo introuvable : " + photoId));
    }

    public void deletePhoto(Long id, Long photoId, Long userId, String role) {
        findOwned(id, userId, role);
        photos.delete(photo(id, photoId));
    }

    private AnimalResponse response(Animal animal) {
        return AnimalResponse.of(animal, photos.refs(List.of(animal.id)).stream().map(r -> r.photoId()).toList());
    }

    private Animal find(Long id) {
        return animals.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Animal introuvable : " + id));
    }

    private Animal findOwned(Long id, Long userId, String role) {
        Animal animal = find(id);
        if (!animal.ownerId.equals(userId) && !isAdmin(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cet animal ne vous appartient pas");
        }
        return animal;
    }

    private static boolean isAdmin(String role) {
        return "ADMIN".equals(role) || "SUPER_ADMIN".equals(role);
    }
}
