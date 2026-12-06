import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ExportDropdownComponent } from './export-dropdown.component';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportService } from '../../shared/export.service';
import { provideTestTranslate } from '../../../testing/translate-testing.helpers';

class ExportDropdownPage {
    constructor(private fixture: ComponentFixture<ExportDropdownComponent>) {}

    public get exportTextButton(): HTMLButtonElement {
        return this.fixture.debugElement.query(By.css('[data-testid="export-text"]'))
            .nativeElement as HTMLButtonElement;
    }

    public get exportPdfButton(): HTMLButtonElement {
        return this.fixture.debugElement.query(By.css('[data-testid="export-pdf"]'))
            .nativeElement as HTMLButtonElement;
    }
}

class ExportServiceMock implements Pick<ExportService, 'exportText' | 'exportPdf'> {
    public exportText = vi.fn();
    public exportPdf = vi.fn();
}

describe('ExportDropdown', () => {
    let fixture: ComponentFixture<ExportDropdownComponent>;
    let exportMock: ExportServiceMock;
    let page: ExportDropdownPage;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [ ExportDropdownComponent ],
            providers: [
                { provide: ExportService, useClass: ExportServiceMock },
                provideTestTranslate()
            ]
        });

        fixture = TestBed.createComponent(ExportDropdownComponent);
        exportMock = TestBed.inject(ExportService) as unknown as ExportServiceMock;
        page = new ExportDropdownPage(fixture);
        fixture.detectChanges();
    });

    it('exports text', () => {
        page.exportTextButton.click();

        expect(exportMock.exportText).toHaveBeenCalled();
    });

    it('export pdf', () => {
        page.exportPdfButton.click();

        expect(exportMock.exportPdf).toHaveBeenCalled();

    });
});
