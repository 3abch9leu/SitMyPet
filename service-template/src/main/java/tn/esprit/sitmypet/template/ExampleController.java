package tn.esprit.sitmypet.template;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/examples")
public class ExampleController {

    public record ExampleRequest(@NotBlank @Size(max = 255) String nom) {
    }

    private final ExampleRepository repository;
    private final AnimalClient animals;

    public ExampleController(ExampleRepository repository, AnimalClient animals) {
        this.repository = repository;
        this.animals = animals;
    }

    /** Lit un animal dans animal-service ; répond quand même si celui-ci est arrêté. */
    @GetMapping("/animal/{id}")
    public AnimalClient.Animal animal(@PathVariable Long id) {
        return animals.get(id);
    }

    @GetMapping
    public List<Example> list() {
        return repository.findAll();
    }

    @GetMapping("/{id}")
    public Example get(@PathVariable Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Exemple introuvable : " + id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Example create(@Valid @RequestBody ExampleRequest request) {
        return repository.save(new Example(request.nom()));
    }

    @PutMapping("/{id}")
    public Example update(@PathVariable Long id, @Valid @RequestBody ExampleRequest request) {
        Example example = get(id);
        example.setNom(request.nom());
        return repository.save(example);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        repository.delete(get(id));
    }
}
