import { Component, inject } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ExportService } from '../../shared/export.service';

@Component({
    selector: 'app-export-dropdown',
    templateUrl: './export-dropdown.component.html',
    styleUrls: ['./export-dropdown.component.scss'],
    imports: [TranslatePipe]
})
export class ExportDropdownComponent {
    private export = inject(ExportService);

    protected exportText(): void {
        this.export.exportText();
    }

    protected exportPdf(): void {
        this.export.exportPdf();
    }
}
