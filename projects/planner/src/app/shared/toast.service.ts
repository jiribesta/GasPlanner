import { Service, signal } from '@angular/core';

// In milliseconds
const DEFAULT_FADEOUT = 5000;

@Service()
export class ToastService {
    private _isToastVisible = signal(false);
    private _textContent = signal('');
    private fadeoutTimer: ReturnType<typeof setTimeout> | undefined;

    public get isToastVisible(): boolean {
        return this._isToastVisible();
    }

    public get textContent(): string {
        return this._textContent();
    }

    public show(text: string): void {
        clearTimeout(this.fadeoutTimer);

        this._textContent.set(text);
        this._isToastVisible.set(true);

        this.fadeoutTimer = setTimeout(() => this.hide(), DEFAULT_FADEOUT);
    }

    public hide(): void {
        clearTimeout(this.fadeoutTimer);
        this.fadeoutTimer = undefined;

        this._isToastVisible.set(false);
    }
}
