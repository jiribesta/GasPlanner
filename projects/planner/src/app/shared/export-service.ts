import { Injectable } from '@angular/core';
import { ClipboardService } from 'ngx-clipboard';
import { DiveSchedules } from './dive.schedules';

@Injectable({
    providedIn: 'root',
})
export class ExportService {
    constructor(
        private clipboard: ClipboardService,
        private schedules: DiveSchedules,
    ) {}

    public exportText(): void {
        
    }
}
