package tn.esprit.sitmypet.template;

import feign.FeignException;
import java.util.concurrent.ExecutionException;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.openfeign.FallbackFactory;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.server.ResponseStatusException;

/** Exemple d'appel à un autre service : trouvé par son nom dans Eureka, sans passer par la passerelle. */
@FeignClient(name = "animal-service", fallbackFactory = AnimalClient.Fallback.class)
public interface AnimalClient {

    /** Contrat de animal-service. Les champs en plus dans la réponse sont ignorés. */
    record Animal(Long id, Long ownerId, String nom, String espece) {
    }

    @GetMapping("/api/animals/{id}")
    Animal get(@PathVariable Long id);

    @Component
    class Fallback implements FallbackFactory<AnimalClient> {
        @Override
        public AnimalClient create(Throwable error) {
            // Le circuit breaker enveloppe l'erreur d'origine.
            Throwable cause = error instanceof ExecutionException ? error.getCause() : error;
            return id -> {
                // « N'existe pas » est une vraie réponse, pas une panne.
                if (cause instanceof FeignException.NotFound) {
                    throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Animal introuvable : " + id);
                }
                LoggerFactory.getLogger(AnimalClient.class).warn("animal-service ne répond pas : {}", cause.toString());
                return new Animal(id, null, "Animal indisponible pour le moment", null);
            };
        }
    }
}
