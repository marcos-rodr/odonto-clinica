package br.uema.odonto.domain.entity;

import jakarta.persistence.*;
import java.time.LocalTime;

@Entity
@Table(name = "clinicas")
public class Clinica {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(nullable = false, length = 255)
    private String endereco;

    @Column(name = "horario_abertura", nullable = false)
    private LocalTime horarioAbertura = LocalTime.of(7, 0);

    @Column(name = "horario_fechamento", nullable = false)
    private LocalTime horarioFechamento = LocalTime.of(20, 0);

    @PrePersist
    protected void onCreate() {
        if (this.horarioAbertura == null) this.horarioAbertura = LocalTime.of(7, 0);
        if (this.horarioFechamento == null) this.horarioFechamento = LocalTime.of(20, 0);
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }
    public String getEndereco() { return endereco; }
    public void setEndereco(String endereco) { this.endereco = endereco; }
    public LocalTime getHorarioAbertura() { return horarioAbertura; }
    public void setHorarioAbertura(LocalTime horarioAbertura) { this.horarioAbertura = horarioAbertura; }
    public LocalTime getHorarioFechamento() { return horarioFechamento; }
    public void setHorarioFechamento(LocalTime horarioFechamento) { this.horarioFechamento = horarioFechamento; }
}
