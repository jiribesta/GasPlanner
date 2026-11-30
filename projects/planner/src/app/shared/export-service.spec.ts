import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExportService } from './export-service';
import { DiveSchedules } from './dive.schedules';
import { UnitConversion } from './UnitConversion';
import { ReloadDispatcher } from './reloadDispatcher';
import { provideTestTranslate } from '../../testing/translate-testing.helpers';

describe('ExportService', () => {
    let sut: ExportService;
    let mockClipboard = { copy: vi.fn() };

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                DiveSchedules,
                ExportService,
                UnitConversion,
                ReloadDispatcher,
                provideTestTranslate()
            ]
        });

        sut = TestBed.inject(ExportService);
    });

    describe('Text Export', () => {
        it('exports default dive', () => {
            sut.exportText();

            expect(mockClipboard.copy).toHaveBeenCalledWith(DEFAULT_DIVE);
        });

        it('shows consumed gas in liters', () => {
            // switch to liters here

            sut.exportText();

            expect(mockClipboard.copy).toHaveBeenCalledWith(DIVE_WITH_LITERS);
        });

        it('uses multiple tanks');

        it('shows issues');
    });

    describe('PDF Export');
});

const DEFAULT_DIVE =
`OC 30 M, 12 MIN

Water: Fresh
Altitude [m.a.s.l.]: 0
Conservatism: Medium (40/85)
Surface Interval [min]: 0

TANKS
────────────────────────────────────────────────
Gas   Size [l]  Pressure [bar]  Consumed [bar]
────────────────────────────────────────────────
Air        15             200    90
────────────────────────────────────────────────

DEPTHS
────────────────────────────────────────────────
From [m]  To [m]  Duration [min]  Tank
────────────────────────────────────────────────
       0      30             1.7  1. Air/15/200
      30      30            10.3  1. Air/15/200
────────────────────────────────────────────────

PLAN
────────────────────────────────────────────────
     Depth [m]  Duration [min]  Run [min]  Gas
────────────────────────────────────────────────
↓           30            1:42       1:42  Air
→           30           10:18      12:00  Air
↑           12            2:00      14:00  Air
↑            3            3:00      17:00  Air
→            3            3:00      20:00  Air
↑            0            1:00      21:00  Air
────────────────────────────────────────────────

SUMMARY
Total duration: 21:00 min
Time to surface: 10 min
No decompression time: 13 min
CNS toxicity: 3%
OTU toxicity: 8

For reference only. Use info at your own risk.
GasPlanner 0.26.1`;

const DIVE_WITH_LITERS =
`OC 30 M, 12 MIN

Water: Fresh
Altitude [m.a.s.l.]: 0
Conservatism: Medium (40/85)
Surface Interval [min]: 0

TANKS
────────────────────────────────────────────────
Gas   Size [l]  Pressure [bar]  Consumed [l]
────────────────────────────────────────────────
Air        15             200    1,229 / 2,893
────────────────────────────────────────────────

DEPTHS
────────────────────────────────────────────────
From [m]  To [m]  Duration [min]  Tank
────────────────────────────────────────────────
       0      30             1.7  1. Air/15/200
      30      30            10.3  1. Air/15/200
────────────────────────────────────────────────

PLAN
────────────────────────────────────────────────
     Depth [m]  Duration [min]  Run [min]  Gas
────────────────────────────────────────────────
↓           30            1:42       1:42  Air
→           30           10:18      12:00  Air
↑           12            2:00      14:00  Air
↑            3            3:00      17:00  Air
→            3            3:00      20:00  Air
↑            0            1:00      21:00  Air
────────────────────────────────────────────────

SUMMARY
Total duration: 21:00 min
Time to surface: 10 min
No decompression time: 13 min
CNS toxicity: 3%
OTU toxicity: 8

For reference only. Use info at your own risk.
GasPlanner 0.26.1`;

const DIVE_WITH_ISSUES =
`OC 55 M, 45 MIN

Water: Brackish (EN13319)
Altitude: 5 m.a.s.l.
Conservatism: Medium (40/85)
Surface Interval: 1:00 min

TANKS
─────────────────────────────────────────────────────
Gas         Size [l]  Pressure [bar]    Consumed [l]
─────────────────────────────────────────────────────
Trimix 20/3       15             200    29
EAN24           11.1             200    200
Helitrox 21/1   11.2             200    200
─────────────────────────────────────────────────────

DEPTHS
─────────────────────────────────────────────────────
From [m]  To [m]  Duration [min]  Tank
─────────────────────────────────────────────────────
       0      55               5  1. Trimix 20/3/15/200
      55      45              30  3. Helitrox 21/1/11.2/200
      45      40              10  2. EAN24/11.1/200
─────────────────────────────────────────────────────

PLAN
─────────────────────────────────────────────────────
     Depth [m]  Duration [min]  Run [min]  Gas
─────────────────────────────────────────────────────
↓           55           05:00      05:00  Trimix 20/3
⇆           45           30:00      35:00  Helitrox 21/1
⇆           40           10:00      45:00  EAN24
↑           24           01:46      46:46  EAN24
→           24           00:52      47:38  EAN24
↑           21           00:20      47:58  EAN24
→           21           03:36      51:34  EAN24
↑           18           00:20      51:54  EAN24
→           18           05:42      57:36  EAN24
↑           15           00:20      57:56  EAN24
→           15           07:56    1:05:52  EAN24
↑           12           00:20    1:06:12  EAN24
→           12           12:36    1:18:48  EAN24
↑            9           01:00    1:19:48  EAN24
→            9           22:14    1:42:02  EAN24
↑            6           01:00    1:43:02  EAN24
→            6           58:48    2:41:50  EAN24
↑            3           01:00    2:42:50  EAN24
→            3         3:38:50    6:21:40  EAN24
↑            0           01:00    6:22:40  EAN24
─────────────────────────────────────────────────────

SUMMARY
Total duration: 6:22:40 min
Time to surface: 391 min
No decompression time: 6 min
CNS toxicity: 46%
OTU toxicity: 71

For reference only. Use info at your own risk.
GasPlanner 0.26.1`;
