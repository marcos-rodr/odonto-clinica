package br.uema.odonto.domain.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tratamento_procedimentos",
       uniqueConstraints = @UniqueConstraint(columnNames = {"tratamento_id", "procedimento_id"}))
public class TratamentoProcedimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tratamento_id", nullable = false)
    private Tratamento tratamento;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "procedimento_id", nullable = false)
    private Procedimento procedimento;

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Tratamento getTratamento() { return tratamento; }
    public void setTratamento(Tratamento tratamento) { this.tratamento = tratamento; }
    public Procedimento getProcedimento() { return procedimento; }
    public void setProcedimento(Procedimento procedimento) { this.procedimento = procedimento; }
}
