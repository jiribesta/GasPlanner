import { TestBed } from '@angular/core/testing';
import { ClipboardService } from 'ngx-clipboard';
import { beforeEach, describe, expect, it } from 'vitest';
import pkg from '../../../../../package.json';
import { provideTestTranslate } from '../../testing/translate-testing.helpers';
import { ExportService } from './export-service';
import { DiveSchedules } from './dive.schedules';
import { UnitConversion } from './UnitConversion';
import { ReloadDispatcher } from './reloadDispatcher';
import { ViewSwitchService } from './viewSwitchService';
import { PlanUrlSerialization } from './PlanUrlSerialization';
import { SettingsNormalizationService } from './settings-normalization.service';
import { ApplicationSettingsService } from './ApplicationSettings';
import { Preferences } from './preferences';
import { ViewStates } from './viewStates';
import { LanguageService } from './language.service';

class MockClipboard implements Pick<ClipboardService, 'copy'> {
    contents = '';

    public copy(text: string): void {
        this.contents = text;
    }
}

describe('ExportService', () => {
    let sut: ExportService;
    let mockClipboard: MockClipboard;
    let schedules: DiveSchedules;
    let viewSwitch: ViewSwitchService;
    let serialization: PlanUrlSerialization;

    function loadSimpleDive(): void {
        const urlDive = '?t=1-15-0-200-0.209-0&de=0-30-102-1,30-30-618-1&di=20,30&o=0,9,3,3,3,18,2,0.85,0.4,3,1.6,30,1.4,10,1,1,0,2,1,0,20,5&ao=1,0';
        serialization.fromUrl(urlDive);
    }

    function loadComplexDive(): void {
        const urlDive = '?t=1-15-0-200-0.2-0.03,2-11.1-0-200-0.24-0,3-11.2-0-200-0.21-0.01&de=0-55-300-1,55-45-1800-3,45-40-600-2&di=20,30&o=5,9,3,3,3,18,2,0.75,0.3,3,1.6,30,1.4,10,1,1,0,2,2,0,20,5&si=3600&ao=1,0';
        serialization.fromUrl(urlDive);
    }

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                ExportService,
                DiveSchedules,
                UnitConversion,
                ReloadDispatcher,
                ViewSwitchService,
                PlanUrlSerialization,
                SettingsNormalizationService,
                ApplicationSettingsService,
                Preferences,
                ViewStates,
                LanguageService,
                provideTestTranslate(),
                { provide: ClipboardService, useClass: MockClipboard }
            ]
        });

        sut = TestBed.inject(ExportService);
        mockClipboard = TestBed.inject(ClipboardService) as unknown as MockClipboard;
        schedules = TestBed.inject(DiveSchedules);
        viewSwitch = TestBed.inject(ViewSwitchService);
        serialization = TestBed.inject(PlanUrlSerialization);

        loadComplexDive();
    });

    describe('Text Export', () => {
        it('includes title', () => {
            sut.exportText();

            expect(mockClipboard.contents).toContain('OC 55 M, 45 MIN');
        });

        it('includes dive parameters', () => {
            sut.exportText();

            const expected = [
                'Water: Brackish (EN13319)',
                'Altitude: 5 m.a.s.l.',
                'Conservatism: Medium (40/85)',
                'Surface Interval: 1:00 min',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes tanks', () => {
            sut.exportText();

            const expected = [
                'TANKS',
                '─────────────────────────────────────────────────────',
                'Gas         Size [l]  Pressure [bar]    Consumed [bar]',
                '─────────────────────────────────────────────────────',
                'Trimix 20/3       15             200    29',
                'EAN24           11.1             200    200',
                'Helitrox 21/1   11.2             200    200',
                '─────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes depths', () => {
            sut.exportText();

            const expected = [
                'DEPTHS',
                '─────────────────────────────────────────────────────',
                'From [m]  To [m]  Duration [min]  Tan',
                '─────────────────────────────────────────────────────',
                '       0      55               5  1. Trimix 20/3/15/200',
                '      55      45              30  3. Helitrox 21/1/11.2/200',
                '      45      40              10  2. EAN24/11.1/200',
                '─────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes waypoint plan', () => {
            sut.exportText();

            const expected = [
                'PLAN',
                '─────────────────────────────────────────────────────',
                '     Depth [m]  Duration [min]  Run [min]  Gas',
                '─────────────────────────────────────────────────────',
                '↓           55           05:00      05:00  Trimix 20/3',
                '⇆           45           30:00      35:00  Helitrox 21/1',
                '⇆           40           10:00      45:00  EAN24',
                '↑           24           01:46      46:46  EAN24',
                '→           24           00:52      47:38  EAN24',
                '↑           21           00:20      47:58  EAN24',
                '→           21           03:36      51:34  EAN24',
                '↑           18           00:20      51:54  EAN24',
                '→           18           05:42      57:36  EAN24',
                '↑           15           00:20      57:56  EAN24',
                '→           15           07:56    1:05:52  EAN24',
                '↑           12           00:20    1:06:12  EAN24',
                '→           12           12:36    1:18:48  EAN24',
                '↑            9           01:00    1:19:48  EAN24',
                '→            9           22:14    1:42:02  EAN24',
                '↑            6           01:00    1:43:02  EAN24',
                '→            6           58:48    2:41:50  EAN24',
                '↑            3           01:00    2:42:50  EAN24',
                '→            3         3:38:50    6:21:40  EAN24',
                '↑            0           01:00    6:22:40  EAN24',
                '─────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes summary', () => {
            sut.exportText();

            const expected = [
                'SUMMARY',
                'Total duration: 6:22:40 min',
                'Time to surface: 391 min',
                'No decompression time: 6 min',
                'CNS toxicity: 46%',
                'OTU toxicity: 71',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes footer', () => {
            sut.exportText();

            const expected = [
                'For reference only. Use info at your own risk.',
                `GasPlanner ${pkg.version}`,
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes issues', () => {
            sut.exportText();

            const expected = [
                'ISSUES',
                '- Not enough gas to realize the dive! Maximum bottom time for current amount of gas is shorter than currently planned dive. Use larger tank, fill it with more gas, reduce dive duration or planned depth.',
                '- 2:43 min, 30 m: Exceeded maximum narcotic depth for selected gas! Reduce the depth or use gas with higher helium content.',
                '- 3:12 min, 35 m: Exceeded maximum recommended gas density! Reduce the depth or use gas with higher helium content (i.e. lower density).',
                '- 5:00 min, 55 m: Gas switch to gas with higher nitrogen content is not recommended! There is a risk of Isobaric Counter Diffusion (ICD). Switch to another gas with higher helium content or lower nitrogen content.Nitrogen increase exceeds the limit of the 1/5 rule by 0.6 percentage points.',
                '- 5:00 min, 55 m: Exceeded maximum recommended gas density! Reduce the depth or use gas with higher helium content (i.e. lower density).',
                '- 35:00 min, 45 m: Exceeded maximum recommended gas density! Reduce the depth or use gas with higher helium content (i.e. lower density).',
                '- 6:16 min, 55 m: No decompression time for current depth exceeded (For no decompression dive set dive time maximum to 6 min)!',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('shows consumed gas in liters when user prefers liters', () => {
            viewSwitch.switchConsumption();

            sut.exportText();

            const expected = [
                'TANKS',
                '─────────────────────────────────────────────────────',
                'Gas         Size [l]  Pressure [bar]    Consumed [l]',
                '─────────────────────────────────────────────────────',
                'Trimix 20/3       15             200    376 / 2,887',
                'EAN24           11.1             200    11,460 / 2,147',
                'Helitrox 21/1   11.2             200    3,608 / 2,160',
                '─────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('omits issues when no issues', () => {
            loadSimpleDive();

            sut.exportText();

            expect(mockClipboard.contents).not.toContain('ISSUES');
        });
    });

    describe('PDF Export');
});
