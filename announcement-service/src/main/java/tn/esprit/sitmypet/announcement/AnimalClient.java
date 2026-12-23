package tn.esprit.sitmypet.announcement;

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

@FeignClient(name = "animal-service", fallbackFactory = AnimalClient.Fallback.class)
interface AnimalClient {

    record Animal(Long id, Long ownerId, String espece) {
    }

    @GetMapping("/api/animals/{id}")
    Animal get(@PathVariable Long id);

    /** Publier est une écriture : si l'animal ne peut pas être vérifié, on refuse au lieu de faire semblant. */
    @Component
    class Fallback implements FallbackFactory<AnimalClient> {
        @Override
        public AnimalClient create(Throwable error) {
            Throwable cause = error instanceof ExecutionException ? error.getCause() : error;
            return id -> {
                if (cause instanceof FeignException.NotFound) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Animal introuvable : " + id);
                }
                LoggerFactory.getLogger(AnimalClient.class).warn("animal-service ne répond pas : {}", cause.toString());
                throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                        "Impossible de vérifier l'animal pour le moment, réessayez dans un instant");
            };
        }
    }
}
