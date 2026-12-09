package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.Dentista;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DentistaRepository extends JpaRepository<Dentista, Integer> {
    boolean existsByCro(String cro);
    boolean existsByCpf(String cpf);
    boolean existsByCroAndIdNot(String cro, Integer id);
    boolean existsByCpfAndIdNot(String cpf, Integer id);
}
