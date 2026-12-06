import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ToastService } from './toast.service';

describe('ToastService', () => {
    let sut: ToastService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [ToastService]
        });

        sut = TestBed.inject(ToastService);
    });

    it('shows toast', () => {
        sut.show('Lorem ipsum');

        expect(sut.isToastVisible).toBe(true);
    });

    it('shows specified toast contents', () => {
        sut.show('Lorem ipsum');

        expect(sut.toastContents).toBe('Lorem ipsum');
    });

    it('hides toast', () => {
        sut.hide();

        expect(sut.isToastVisible).toBe(false);
    });
});
