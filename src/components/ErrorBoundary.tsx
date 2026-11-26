import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F1E6] text-[#29231E] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFCF7] border border-[#38291F]/10 rounded-2xl p-8 text-center shadow-sm">
            <h2 className="font-serif text-2xl font-semibold text-[#38291F] mb-3">
              Não foi possível carregar esta seção
            </h2>
            <p className="text-sm text-[#29231E]/75 mb-6 leading-relaxed">
              Houve uma falha momentânea ao processar os dados. Atualize a página para continuar navegando pelo catálogo.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-[#94621D] text-[#FFFCF7] text-sm font-medium hover:bg-[#38291F] transition-colors cursor-pointer"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
