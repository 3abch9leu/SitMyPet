package tn.esprit.sitmypet.animal;

import jakarta.validation.Valid;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** X-User-Id et X-User-Role sont ajoutés par la passerelle après vérification du jeton. */
@RestController
@RequestMapping("/api/animals")
public class AnimalController {
    private static final String ID = "X-User-Id";
    private static final String ROLE = "X-User-Role";

    private final AnimalService service;

    AnimalController(AnimalService service) {
        this.service = service;
    }

    @GetMapping
    public List<AnimalResponse> list(@RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        return service.list(userId, role);
    }

    @GetMapping("/{id}")
    public AnimalResponse get(@PathVariable Long id) {
        return service.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AnimalResponse create(@Valid @RequestBody AnimalRequest request, @RequestHeader(ID) Long userId,
            @RequestHeader(ROLE) String role) {
        return service.create(request, userId, role);
    }

    @PutMapping("/{id}")
    public AnimalResponse update(@PathVariable Long id, @Valid @RequestBody AnimalRequest request,
            @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        return service.update(id, request, userId, role);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) {
        service.delete(id, userId, role);
    }

    @PostMapping(path = "/{id}/photos", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public AnimalResponse addPhoto(@PathVariable Long id, @RequestPart MultipartFile photo,
            @RequestHeader(ID) Long userId, @RequestHeader(ROLE) String role) throws IOException {
        return service.addPhoto(id, photo, userId, role);
    }

    @GetMapping("/{id}/photos/{photoId}")
    public ResponseEntity<byte[]> photo(@PathVariable Long id, @PathVariable Long photoId) {
        AnimalPhoto photo = service.photo(id, photoId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(photo.contentType))
                // Le navigateur ne doit jamais interpréter un fichier envoyé comme autre chose qu'une image.
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic())
                .body(photo.data);
    }

    @DeleteMapping("/{id}/photos/{photoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deletePhoto(@PathVariable Long id, @PathVariable Long photoId, @RequestHeader(ID) Long userId,
            @RequestHeader(ROLE) String role) {
        service.deletePhoto(id, photoId, userId, role);
    }
}
