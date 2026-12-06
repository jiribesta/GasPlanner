import { Service, signal } from "@angular/core";

@Service()
export class ToastService {
    private _isToastVisible = signal(false);
    private _textContent = signal('');

    public get isToastVisible(): boolean {
        return this._isToastVisible();
    }

    public get textContent(): string {
        return this._textContent();
    }

    public show(text: string): void {
        this._textContent.set(text);
        this._isToastVisible.set(true);
    }

    public hide(): void {
        this._isToastVisible.set(false);
    }
}
