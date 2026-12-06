import { TestBed } from '@angular/core/testing';
import { ClipboardService as Clipboard, IClipboardResponse } from 'ngx-clipboard';
import { beforeEach, describe, expect, it } from 'vitest';
import { Subject } from 'rxjs';
import { ClipboardService } from './clipboard.service';
import { ToastService } from './toast.service';

class MockClipboard implements Pick<Clipboard, 'copy' | 'copyResponse$'> {
    private responseSubject = new Subject<IClipboardResponse>();
    public contents = '';
    public copyResponse$ = this.responseSubject.asObservable();

    public copy(text: string): void {
        this.contents = text;
    }

    public emitResponse(isSuccess: boolean): void {
        this.responseSubject.next({ isSuccess } as IClipboardResponse);
    }
}

describe('ClipboardService', () => {
    let sut: ClipboardService;
    let mockClipboard: MockClipboard;
    let toast: ToastService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                ClipboardService,
                ToastService,
                { provide: Clipboard, useClass: MockClipboard }
            ]
        });

        sut = TestBed.inject(ClipboardService);
        mockClipboard = TestBed.inject(Clipboard) as unknown as MockClipboard;
        toast = TestBed.inject(ToastService);
    });

    it('copies specified text to clipboard', () => {
        sut.copy('Lorem ipsum');

        expect(mockClipboard.contents).toBe('Lorem ipsum');
    });

    it('shows toast on copy success', () => {
        sut.copy('Lorem ipsum');
        mockClipboard.emitResponse(true);

        expect(toast.isToastVisible).toBe(true);
    });

    it('shows toast on copy failure', () => {
        mockClipboard.emitResponse(false);

        expect(toast.isToastVisible).toBe(true);
    });

    it('shows copy error message on copy failure', () => {
        mockClipboard.emitResponse(false);

        expect(toast.contents).toBe('clipboard.toastFailure');
    });
});
