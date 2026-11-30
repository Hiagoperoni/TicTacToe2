/**
 * Modal "Como Jogar" em 3 passos diretos (SPEC-005 R5.5).
 */

export function TutorialModal({ onClose }: { readonly onClose: () => void }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="tutorial-title" data-testid="tutorial-modal">
      <div className="modal-card">
        <div className="modal-card__header">
          <h2 id="tutorial-title" className="modal-card__title">Como jogar</h2>
          <button type="button" className="icon-btn" data-testid="close-tutorial" onClick={onClose}>
            Fechar
          </button>
        </div>
        <div className="tutorial-step">
          <strong>1. Vença quadrantes 3×3</strong>
          <p>O tabuleiro tem 9 quadrantes. Alinhe 3 marcas dentro de um quadrante para conquistá-lo no jogo maior.</p>
        </div>
        <div className="tutorial-step">
          <strong>2. Sua jogada guia o oponente</strong>
          <p>A posição da célula onde você joga define o quadrante obrigatório do próximo turno. O contorno laranja mostra esse destino antes de confirmar.</p>
        </div>
        <div className="tutorial-step">
          <strong>3. Jogada livre e vitória</strong>
          <p>Se enviar o oponente a um quadrante já fechado, ele ganha jogada livre. Vence quem alinhar 3 quadrantes conquistados.</p>
        </div>
        <button type="button" className="primary-btn" onClick={onClose}>
          Entendi
        </button>
      </div>
    </div>
  );
}
