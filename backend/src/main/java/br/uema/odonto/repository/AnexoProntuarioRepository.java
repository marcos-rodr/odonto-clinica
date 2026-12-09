package br.uema.odonto.repository;

import br.uema.odonto.domain.entity.AnexoProntuario;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AnexoProntuarioRepository extends JpaRepository<AnexoProntuario, Integer> {
    List<AnexoProntuario> findByProntuario_IdOrderByDataUploadDesc(Integer prontuarioId);
}
