package tn.esprit.sitmypet.announcement;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    /** Annonces ouvertes et pas encore commencées ; un critère null n'est pas appliqué. */
    @Query("""
            select a from Announcement a where a.statut = OUVERTE and a.dateDebut >= :today
            and (:espece is null or a.espece = :espece)
            and (:ville is null or locate(lower(:ville), lower(a.adresse)) > 0)
            and (:du is null or a.dateDebut >= :du)
            and (:au is null or a.dateFin <= :au)
            and (:prixMax is null or a.remunerationMax <= :prixMax)""")
    Page<Announcement> search(LocalDate today, String espece, String ville, LocalDate du, LocalDate au,
            BigDecimal prixMax, Pageable page);

    List<Announcement> findByOwnerIdOrderByIdDesc(Long ownerId);

    /** En une seule requête : deux gardiens acceptés en même temps ne peuvent pas réussir tous les deux. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Announcement a set a.statut = :next where a.id = :id and a.statut = OUVERTE")
    int close(Long id, Announcement.Statut next);
}
