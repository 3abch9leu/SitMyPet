package tn.esprit.sitmypet.animal;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

interface AnimalRepository extends JpaRepository<Animal, Long> {
    List<Animal> findByOwnerId(Long ownerId);
}
