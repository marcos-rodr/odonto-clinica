package br.uema.odonto.domain.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "registros_clinicos")
public class RegistroClinico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    // LAZY proxy: never serialize it (Jackson fails on the Hibernate interceptor).
    // Clients get only the id via getProntuarioId().
    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prontuario_id", nullable = false)
    private Prontuario prontuario;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "procedimento_id")
    private Procedimento procedimento;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "tratamento_id")
    private Tratamento tratamento;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String descricao;

    @Column(name = "data_registro", updatable = false)
    private LocalDateTime dataRegistro = LocalDateTime.now();

    @PrePersist
    protected void onCreate() {
        if (this.dataRegistro == null) this.dataRegistro = LocalDateTime.now();
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Prontuario getProntuario() { return prontuario; }

    @JsonProperty("prontuarioId")
    public Integer getProntuarioId() { return prontuario != null ? prontuario.getId() : null; }

    public void setProntuario(Prontuario prontuario) { this.prontuario = prontuario; }
    public Procedimento getProcedimento() { return procedimento; }
    public void setProcedimento(Procedimento procedimento) { this.procedimento = procedimento; }
    public Tratamento getTratamento() { return tratamento; }
    public void setTratamento(Tratamento tratamento) { this.tratamento = tratamento; }
    public String getDescricao() { return descricao; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public LocalDateTime getDataRegistro() { return dataRegistro; }
    public void setDataRegistro(LocalDateTime dataRegistro) { this.dataRegistro = dataRegistro; }
}
