package tn.esprit.sitmypet.animal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AnimalPhotoRepository extends JpaRepository<AnimalPhoto, Long> {

    record Ref(Long animalId, Long photoId) {
    }

    /** Numéros seulement : ne pas charger les images pour afficher une liste. */
    @Query("select new tn.esprit.sitmypet.animal.AnimalPhotoRepository$Ref(p.animal.id, p.id) "
            + "from AnimalPhoto p where p.animal.id in :animalIds order by p.id")
    List<Ref> refs(Collection<Long> animalIds);

    Optional<AnimalPhoto> findByIdAndAnimalId(Long id, Long animalId);

    int countByAnimalId(Long animalId);

    @Modifying
    @Query("delete from AnimalPhoto p where p.animal.id = :animalId")
    void deleteAllOf(Long animalId);
}
