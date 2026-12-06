import { DatePipe } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ClipboardService } from 'ngx-clipboard';
import { beforeEach, describe, expect, it } from 'vitest';
import pkg from '../../../../../package.json';
import { provideTestTranslate } from '../../testing/translate-testing.helpers';
import { ExportService } from './export.service';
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
import { StandardGradientsService } from './standard-gradients.service';
import { DurationPipe } from '../pipes/duration.pipe';
import { LocaleNumberPipe } from '../pipes/locale-number.pipe';
import { PlannerService } from './planner.service';
import { WorkersFactoryCommon } from './serial.workers.factory';
import { StopsFilter } from './stopsFilter.service';

class MockClipboard implements Pick<ClipboardService, 'copy'> {
    contents = '';

    public copy(text: string): void {
        this.contents = text;
    }
}

describe('ExportService', () => {
    let sut: ExportService;
    let mockClipboard: MockClipboard;
    let viewSwitch: ViewSwitchService;
    let serialization: PlanUrlSerialization;
    let planner: PlannerService;

    function loadSimpleDive(): void {
        const urlDive = '?t=1-15-0-200-0.209-0&de=0-30-102-1,30-30-618-1&di=20,30&o=0,9,3,3,3,18,2,0.85,0.4,3,1.6,30,1.4,10,1,1,0,2,1,0,20,5&ao=1,0';
        serialization.fromUrl(urlDive);
        planner.calculate(1); // 1 because it's the default dive
    }

    function loadComplexDive(): void {
        const urlDive = '?t=1-15-0-200-0.2-0.03,2-11.1-0-200-0.24-0,3-11.2-0-200-0.21-0.01&de=0-55-300-1,55-45-1800-3,45-40-600-2&di=20,30&o=5,9,3,3,3,18,2,0.75,0.3,3,1.6,30,1.4,10,1,1,0,2,2,0,20,5&si=3600&ao=1,0';
        serialization.fromUrl(urlDive);
        planner.calculate(2);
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
                StopsFilter,
                StandardGradientsService,
                LocaleNumberPipe,
                DurationPipe,
                DatePipe,
                PlannerService,
                WorkersFactoryCommon,
                provideTestTranslate(),
                { provide: ClipboardService, useClass: MockClipboard }
            ]
        });

        sut = TestBed.inject(ExportService);
        mockClipboard = TestBed.inject(ClipboardService) as unknown as MockClipboard;
        viewSwitch = TestBed.inject(ViewSwitchService);
        serialization = TestBed.inject(PlanUrlSerialization);
        planner = TestBed.inject(PlannerService);

        loadComplexDive();
    });

    describe('Text Export', () => {
        it('includes title', () => {
            sut.exportText();

            expect(mockClipboard.contents).toContain('2. circuit.oc 55 m, 45 min');
        });

        it('includes dive options', () => {
            sut.exportText();

            const expected = [
                'salinity.label: salinity.brackish',
                'altitude.label: 5 m.a.s.l',
                'gradients.title: gradients.high',
                'surfaceInterval.label: 01:00 min',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes tanks', () => {
            sut.exportText();

            const expected = [
                'EXPORT.TANKS',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
                'waypointsTable.gas  tanksComplex.size [l]  tanksComplex.pressure [bar]  diveInfo.consumedTab [bar]  export.rockBottom [bar]',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
                'Trimix 20/3                            15                          200  29                          30',
                'EAN24                                  11                          200  200                         200',
                'Helitrox 21/1                          11                          200  200                         200',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes waypoint plan', () => {
            sut.exportText();

            const expected = [
                'EXPORT.PLAN',
                '───────────────────────────────────────────────────────────────────────────────────────────────────────',
                'waypointsTable.gas  waypointsTable.depth [m]  waypointsTable.duration [min]  waypointsTable.run [min]',
                '───────────────────────────────────────────────────────────────────────────────────────────────────────',
                'Trimix 20/3                               55                          05:00                     05:00',
                'Helitrox 21/1                             45                          30:00                     35:00',
                'EAN24                                     40                          10:00                     45:00',
                'EAN24                                     24                          01:46                     46:46',
                'EAN24                                     24                          00:51                     47:37',
                'EAN24                                     21                          00:20                     47:57',
                'EAN24                                     21                          03:31                     51:28',
                'EAN24                                     18                          00:20                     51:48',
                'EAN24                                     18                          05:43                     57:31',
                'EAN24                                     15                          00:20                     57:51',
                'EAN24                                     15                          07:32                   1:05:23',
                'EAN24                                     12                          00:20                   1:05:43',
                'EAN24                                     12                          11:03                   1:16:46',
                'EAN24                                      9                          01:00                   1:17:46',
                'EAN24                                      9                          17:34                   1:35:20',
                'EAN24                                      6                          01:00                   1:36:20',
                'EAN24                                      6                          30:28                   2:06:48',
                'EAN24                                      3                          01:00                   2:07:48',
                'EAN24                                      3                        1:03:47                   3:11:35',
                'EAN24                                      0                          01:00                   3:12:35',
                '───────────────────────────────────────────────────────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes summary', () => {
            sut.exportText();

            const expected = [
                'EXPORT.SUMMARY',
                'diveInfo.totalDiveTime: 3:12:35 min',
                'diveInfo.timeToSurface: 195 min',
                'diveInfo.noDecoTime: 6 min',
                'diveInfo.cnsToxicity: 27%',
                'diveInfo.otuToxicity: 70',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes issues', () => {
            sut.exportText();

            const expected = [
                'EXPORT.ISSUES',
                '- diveIssues.notEnoughGasShort',
                '- 2:43 min, 30 m: diveIssues.mndExceeded',
                '- 3:12 min, 35 m: diveIssues.highDensity',
                '- 5:00 min, 55 m: diveIssues.highN2Switch diveIssues.highN2SwitchOverLimit',
                '- 5:00 min, 55 m: diveIssues.highDensity',
                '- 35:00 min, 45 m: diveIssues.highDensity',
                '- 6:16 min, 55 m: diveIssues.noDecoPrefix 6 diveIssues.noDecoSuffix',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('includes footer', () => {
            sut.exportText();

            const expected = [
                'about.disclaimerLabel',
                `GasPlanner ${pkg.version}`,
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('shows consumed gas in liters when user prefers liters', () => {
            viewSwitch.switchConsumption();

            sut.exportText();

            const expected = [
                'EXPORT.TANKS',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
                'waypointsTable.gas  tanksComplex.size [l]  tanksComplex.pressure [bar]  diveInfo.consumedTab [l]  export.rockBottom [l]',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
                'Trimix 20/3                            15                          200  376                       391',
                'EAN24                                  11                          200  6,202                     9,643',
                'Helitrox 21/1                          11                          200  3,608                     5,413',
                '─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────',
            ].join('\n');
            expect(mockClipboard.contents).toContain(expected);
        });

        it('omits issues when there are no issues', () => {
            loadSimpleDive();

            sut.exportText();

            expect(mockClipboard.contents).not.toContain('EXPORT.ISSUES');
        });

        it.todo('shows confirmation popup', () => {});
    });

    describe('PDF Export');
});
