import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CefalometriaEditor } from '../CefalometriaEditor';
import type { EstudioCefalometrico } from '@/types/cefalometria';

vi.mock('@/api/cefalometria', () => ({
  esRutaDeposito: () => false,
  useUrlImagenCefalometria: () => ({ data: undefined, isError: false }),
}));

vi.mock('@/lib/imprimir', () => ({ imprimirInformeCefalometrico: vi.fn() }));

vi.mock('sonner', () => ({
  toast: { info: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));

const estudio: EstudioCefalometrico = {
  id: 'estudio-1',
  paciente_id: 'paciente-1',
  fecha: '2026-10-02',
  titulo: 'Teleradiografía lateral',
  tipo: 'teleradiografia_lateral',
  imagen_url: 'data:image/png;base64,iVBORw0KGgo=',
  puntos: {},
  calibracion: { distanciaRealMm: 10 },
};

describe('CefalometriaEditor', () => {
  it('coloca el primer punto de Ricketts al hacer clic sobre la radiografía', () => {
    const { container } = render(<CefalometriaEditor estudio={estudio} onGuardar={vi.fn()} />);
    const imagen = container.querySelector('img') as HTMLImageElement;
    Object.defineProperty(imagen, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 800, height: 800 }),
    });

    const superficie = container.querySelector('svg.absolute');
    expect(superficie).not.toBeNull();
    fireEvent.mouseDown(superficie!.querySelector('rect')!, { clientX: 400, clientY: 420 });

    expect(superficie!.querySelector('circle[cx="400"][cy="420"]')).toBeInTheDocument();
  });

  it('permite corregir a mano la mandíbula sin mover los puntos, y lo guarda', async () => {
    const onGuardar = vi.fn();
    const puntos = {
      Me: { x: 500, y: 600 },
      Go: { x: 300, y: 500 },
      Co: { x: 280, y: 300 },
      Ar: { x: 270, y: 330 },
    };
    const { container, getByRole } = render(
      <CefalometriaEditor estudio={{ ...estudio, puntos }} onGuardar={onGuardar} />
    );
    const imagen = container.querySelector('img') as HTMLImageElement;
    Object.defineProperty(imagen, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 800, height: 800 }),
    });

    fireEvent.click(getByRole('button', { name: 'Ajustar líneas' }));
    const nodo = container.querySelector('circle[data-nodo="mandibula:1"]') as SVGCircleElement;
    expect(nodo).not.toBeNull();
    fireEvent.mouseDown(nodo, { button: 0 });
    fireEvent.mouseMove(nodo, { clientX: 444, clientY: 555 });
    fireEvent.mouseUp(nodo);

    const movido = container.querySelector('circle[data-nodo="mandibula:1"]')!;
    expect(movido.getAttribute('cx')).toBe('444');
    expect(movido.getAttribute('cy')).toBe('555');

    fireEvent.click(getByRole('button', { name: /Guardar Trazado/i }));
    await waitFor(() => expect(onGuardar).toHaveBeenCalled());
    const guardado = onGuardar.mock.calls[0][0] as EstudioCefalometrico;
    expect(guardado.calibracion.contornos?.mandibula[1]).toEqual({ x: 444, y: 555 });
    expect(guardado.puntos).toEqual(puntos);
  });

  it('permite scroll bidireccional y redimensiona el lienzo al hacer zoom', () => {
    const { container, getByTitle } = render(<CefalometriaEditor estudio={estudio} onGuardar={vi.fn()} />);
    const scroller = container.querySelector('.overflow-auto');
    expect(scroller).not.toBeNull();

    const canvasWrapper = scroller!.querySelector('.relative.inline-block') as HTMLElement;
    expect(canvasWrapper.style.width).toBe('800px');
    expect(canvasWrapper.style.height).toBe('800px');

    fireEvent.click(getByTitle('Acercar (Zoom In)'));
    expect(canvasWrapper.style.width).toBe('960px');
    expect(canvasWrapper.style.height).toBe('960px');

    fireEvent.click(getByTitle('Restablecer vista 100% y posición'));
    expect(canvasWrapper.style.width).toBe('800px');
    expect(canvasWrapper.style.height).toBe('800px');
  });

  it('reorganiza Cambiar imagen y Limpiar trazado en la barra y alterna el modo Solo Rayos X', () => {
    const { getByRole, queryByRole } = render(
      <CefalometriaEditor estudio={estudio} onGuardar={vi.fn()} />
    );

    expect(getByRole('button', { name: /Cambiar imagen/i })).toBeInTheDocument();
    expect(getByRole('button', { name: /Limpiar trazado/i })).toBeInTheDocument();

    const btnSoloRayosX = getByRole('button', { name: /Solo Rayos X/i });
    fireEvent.click(btnSoloRayosX);

    expect(queryByRole('button', { name: /Cambiar imagen/i })).toBeNull();
    expect(queryByRole('button', { name: /Limpiar trazado/i })).toBeNull();

    const btnMostrarEdicion = getByRole('button', { name: /Mostrar edición/i });
    fireEvent.click(btnMostrarEdicion);

    expect(getByRole('button', { name: /Cambiar imagen/i })).toBeInTheDocument();
    expect(getByRole('button', { name: /Limpiar trazado/i })).toBeInTheDocument();
  });

  it('convierte URLs remotas de imagen a blob: same-origin para evitar tainting de canvas y las revoca al desmontar', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      blob: async () => new Blob(['img'], { type: 'image/jpeg' }),
    } as Response);
    const origCreateObjectURL = URL.createObjectURL;
    const origRevokeObjectURL = URL.revokeObjectURL;
    const createSpy = vi.fn().mockReturnValue('blob:https://odonto-pied.vercel.app/mock-xray');
    const revokeSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeSpy,
    });

    try {
      const estudioRemoto: EstudioCefalometrico = {
        ...estudio,
        id: 'estudio-remoto',
        imagen_url: 'https://ejemplo.supabase.co/storage/v1/object/sign/cefalometria/placa.jpg',
      };
      const { container, unmount } = render(
        <CefalometriaEditor estudio={estudioRemoto} onGuardar={vi.fn()} />
      );

      await waitFor(() => {
        const imagen = container.querySelector('img') as HTMLImageElement | null;
        expect(imagen?.getAttribute('src')).toBe('blob:https://odonto-pied.vercel.app/mock-xray');
      });
      expect(fetchSpy).toHaveBeenCalledWith(
        estudioRemoto.imagen_url,
        expect.objectContaining({ mode: 'cors', cache: 'no-store' })
      );

      unmount();
      expect(revokeSpy).toHaveBeenCalledWith('blob:https://odonto-pied.vercel.app/mock-xray');
    } finally {
      fetchSpy.mockRestore();
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        writable: true,
        value: origCreateObjectURL,
      });
      Object.defineProperty(URL, 'revokeObjectURL', {
        configurable: true,
        writable: true,
        value: origRevokeObjectURL,
      });
    }
  });
});
