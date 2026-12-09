package br.uema.odonto.domain.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "estoque_lotes")
public class EstoqueLote {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "insumo_id", nullable = false)
    private Insumo insumo;

    @Column(name = "quantidade_disponivel", nullable = false, precision = 10, scale = 3)
    private BigDecimal quantidadeDisponivel = BigDecimal.ZERO;

    @Column(name = "data_validade", nullable = false)
    private LocalDate dataValidade;

    @Column(name = "prazo_aviso_dias", nullable = false)
    private Integer prazoAvisoDias = 20;

    @Column(name = "data_aviso")
    private LocalDate dataAviso;

    @Column(name = "criado_em", updatable = false)
    private LocalDateTime criadoEm = LocalDateTime.now();

    @PrePersist
    @PreUpdate
    protected void calcularDataAviso() {
        if (this.prazoAvisoDias == null) this.prazoAvisoDias = 20;
        if (this.dataValidade != null) {
            this.dataAviso = this.dataValidade.minusDays(this.prazoAvisoDias);
        }
        if (this.criadoEm == null) this.criadoEm = LocalDateTime.now();
        if (this.quantidadeDisponivel == null) this.quantidadeDisponivel = BigDecimal.ZERO;
    }

    public Integer getId() { return id; }
    public void setId(Integer id) { this.id = id; }
    public Insumo getInsumo() { return insumo; }
    public void setInsumo(Insumo insumo) { this.insumo = insumo; }
    public BigDecimal getQuantidadeDisponivel() { return quantidadeDisponivel; }
    public void setQuantidadeDisponivel(BigDecimal quantidadeDisponivel) { this.quantidadeDisponivel = quantidadeDisponivel; }
    public LocalDate getDataValidade() { return dataValidade; }
    public void setDataValidade(LocalDate dataValidade) { this.dataValidade = dataValidade; }
    public Integer getPrazoAvisoDias() { return prazoAvisoDias; }
    public void setPrazoAvisoDias(Integer prazoAvisoDias) { this.prazoAvisoDias = prazoAvisoDias; }
    public LocalDate getDataAviso() { return dataAviso; }
    public void setDataAviso(LocalDate dataAviso) { this.dataAviso = dataAviso; }
    public LocalDateTime getCriadoEm() { return criadoEm; }
    public void setCriadoEm(LocalDateTime criadoEm) { this.criadoEm = criadoEm; }
}
