package tn.esprit.sitmypet.announcement;

import java.time.LocalDate;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AnnouncementRepository extends JpaRepository<Announcement, Long> {

    List<Announcement> findByStatutAndDateDebutGreaterThanEqualOrderByDateDebut(Announcement.Statut statut, LocalDate from);

    List<Announcement> findByOwnerIdOrderByIdDesc(Long ownerId);

    /** En une seule requête : deux gardiens acceptés en même temps ne peuvent pas réussir tous les deux. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Announcement a set a.statut = :next where a.id = :id and a.statut = OUVERTE")
    int close(Long id, Announcement.Statut next);
}
