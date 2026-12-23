package tn.esprit.sitmypet.animal;

import jakarta.persistence.*;

// shortcut: images dans MySQL, à déplacer vers un stockage de fichiers au-delà de quelques milliers de photos.
@Entity
@Table(name = "animal_photos")
class AnimalPhoto {
    static final int MAX_BYTES = 5 * 1024 * 1024;

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    Animal animal;
    @Column(nullable = false, length = 20)
    String contentType;
    @Lob
    @Column(nullable = false, length = MAX_BYTES)
    byte[] data;
}
