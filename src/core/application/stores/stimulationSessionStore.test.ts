import { StimulationLocation } from '@/core/domain';
import { StimulationObservedEffectFormValues } from '@/ui/core/types';

import { StimulationSessionStore } from './stimulationSessionStore';
import { StimulationParameters } from '../../domain/stimulation';


test('add electrode and stim point', () => {
    const store = new StimulationSessionStore();
    store.addElectrode('E1');
    expect(store.electrodeCount).toBe(1);
});

test('serialization roundtrip', () => {
    const store = new StimulationSessionStore();
    const values = { patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, ...values }));
    expect(store.session.patientId).toBe('p1')
    expect(store.session.electrodeParameters).toEqual(values.electrodeParameters)
    expect(store.session.electrodes).toEqual(values.electrodes)
});

test('validationErrors computed', () => {
    const store = new StimulationSessionStore();
    expect(store.validationErrors.has('patientId')).toBe(true);
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    expect(store.validationErrors.has('patientId')).toBe(false);
});

test('isDirty and markSaved', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    expect(store.isDirty).toBe(false);
    store.addElectrode('E1');
    expect(store.isDirty).toBe(true);
    store.markSaved();
    expect(store.isDirty).toBe(false);
});

test('canSave computed', () => {
    const store = new StimulationSessionStore();
    expect(store.canSave).toBe(false); // no patientId = validation error
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    expect(store.canSave).toBe(true); // clean, no dirty
    store.addElectrode('E1');
    expect(store.canSave).toBe(true); // dirty but no validation errors
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: '', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    expect(store.canSave).toBe(false); // dirty with validation error
});

test('setDefaultElectrodeConfig sets default config', () => {
    const store = new StimulationSessionStore();
    const cfg = { id: 'cfg1', manufacturer: 'M', model: 'Model', nContacts: 4, diameter: 0.9, separation: 3, length: 2.3 };
    store.session.usedElectrodeConfigs.push(cfg);
    store.setDefaultElectrodeConfig('cfg1');
    expect(store.session.electrodeParameters?.id).toBe('cfg1');
    expect(store.isDirty).toBe(true);
});

test('confirmElectrode', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    expect(store.session.electrodes[0].confirmed).toBe(false);
    store.confirmElectrode(0);
    expect(store.session.electrodes[0].confirmed).toBe(true);
    expect(store.isDirty).toBe(true);
});

test('updateElectrodeLabel', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    store.updateElectrodeLabel(0, 'A2');
    expect(store.session.electrodes[0].label).toBe('A2');
    expect(store.isDirty).toBe(true);
});

test('updateElectrodeSide', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    expect(store.session.electrodes[0].side).toBeUndefined();
    store.updateElectrodeSide(0, 'left');
    expect(store.session.electrodes[0].side).toBe('left');
    store.updateElectrodeSide(0, 'right');
    expect(store.session.electrodes[0].side).toBe('right');
    store.updateElectrodeSide(0, undefined);
    expect(store.session.electrodes[0].side).toBeUndefined();
    expect(store.isDirty).toBe(true);
});


test('updateStimulationPointLocation', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    store.updateStimulationPointLocation(0, 0, { type: 'mni', vep: '', destrieux: '', mni: { x: 10, y: 20, z: 30 }, isWhiteMatter: false, isDone: true } as StimulationLocation);
    const point = store.session.electrodes[0].stimulationPoints[0];
    expect(point.location.type).toBe('mni');
    expect(point.location.mni).toEqual({ x: 10, y: 20, z: 30 });
    expect(point.location.isDone).toBe(true);
    expect(store.isDirty).toBe(true);
});

test('addStimulation', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation);
    
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(1);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].parameters.amplitude).toBe(2.0);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].task.category).toBe('language');
    expect(store.isDirty).toBe(true);
});

test('deleteStimulation removes stimulation by indices', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation1 = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    const stimulation2 = {
        time: '2024-01-01T11:00:00Z',
        parameters: new StimulationParameters({ amplitude: 3.0, duration: 4, frequency: 60, lengthPath: 400 }),
        task: { category: 'memory', subcategory: 'recall', characteristic: 'verbal' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation1);
    store.addStimulation(0, 0, stimulation2);
    
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(2);
    
    // Delete first stimulation (index 0)
    store.deleteStimulation(0, 0, 0);
    
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(1);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].time).toBe('2024-01-01T11:00:00Z');
    expect(store.isDirty).toBe(true);
});

test('deleteStimulation handles out of bounds indices gracefully', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation);
    
    // Try to delete with invalid electrode index
    store.deleteStimulation(999, 0, 0);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(1);
    
    // Try to delete with invalid stim point index
    store.deleteStimulation(0, 999, 0);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(1);
    
    // Try to delete with invalid stimulation index
    store.deleteStimulation(0, 0, 999);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(1);
    
    // Valid delete should work
    store.deleteStimulation(0, 0, 0);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations.length).toBe(0);
});

test('deleteStimulation marks dirty', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation);
    store.markSaved();
    expect(store.isDirty).toBe(false);
    
    store.deleteStimulation(0, 0, 0);
    expect(store.isDirty).toBe(true);
});

test('loadFromJson captures snapshot and clears dirty', () => {
    const store = new StimulationSessionStore();
    store.addElectrode('E1');
    expect(store.isDirty).toBe(true);
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    expect(store.isDirty).toBe(false);
    expect(store.lastSavedSnapshot?.patientId).toBe('p1');
    expect(store.electrodeCount).toBe(0);
});

test('toJson includes schemaVersion 3', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    const json = store.toJson();
    const parsed = JSON.parse(json);
    expect(parsed.schemaVersion).toBe(3);
    expect(parsed.patientId).toBe('p1');
});

test('setElectrodes replaces electrode array and marks dirty', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    expect(store.isDirty).toBe(false);
    store.setElectrodes([{ label: 'E1', side: 'left', confirmed: false, stimulationPoints: [] }]);
    expect(store.isDirty).toBe(true);
    expect(store.session.electrodes).toEqual([{ label: 'E1', side: 'left', confirmed: false, stimulationPoints: [] }]);
});

test('setElectrodeConfig same contact count preserves stimulation points', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 'cfg1', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    store.updateStimulationPointLocation(0, 0, { type: 'mni', vep: '', destrieux: '', mni: { x: 10, y: 20, z: 30 }, isWhiteMatter: false, isDone: true } as StimulationLocation);

    const cfg2 = { id: 'cfg2', manufacturer: 'M', model: 'Model', nContacts: 2, diameter: 0.9, separation: 3, length: 2.3 };
    store.session.usedElectrodeConfigs.push(cfg2);
    store.setElectrodeConfig(0, 'cfg2');

    expect(store.session.electrodes[0].configId).toBe('cfg2');
    expect(store.session.electrodes[0].stimulationPoints).toHaveLength(1);
    expect(store.session.electrodes[0].stimulationPoints[0].location.mni).toEqual({ x: 10, y: 20, z: 30 });
    expect(store.isDirty).toBe(true);
});

test('setElectrodeConfig different contact count regenerates stimulation points', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 'cfg1', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');

    const cfg3 = { id: 'cfg3', manufacturer: 'M', model: 'Model', nContacts: 4, diameter: 0.9, separation: 3, length: 2.3 };
    store.session.usedElectrodeConfigs.push(cfg3);
    store.setElectrodeConfig(0, 'cfg3');

    expect(store.session.electrodes[0].configId).toBe('cfg3');
    expect(store.session.electrodes[0].stimulationPoints).toHaveLength(cfg3.nContacts - 1);
    expect(store.session.electrodes[0].stimulationPoints[0].location.type).toBe('vep');
    expect(store.isDirty).toBe(true);
});

test('updateStimulation replaces stimulation by indices', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation);
    
    const updatedStimulation = {
        time: '2024-01-01T10:30:00Z',
        parameters: new StimulationParameters({ amplitude: 3.0, duration: 4, frequency: 60, lengthPath: 400 }),
        task: { category: 'memory', subcategory: 'recall', characteristic: 'verbal' },
        effect: { 
            observed_effect: [{ class: '', descriptor: '', details: '', comment: 'Updated effect' }], 
            epi_manifestation: 'Updated', 
            contact_in_epi_zone: 'yes', 
            contact_in_epi_zone_comments: '', 
            post_discharge: true, 
            pd_duration: '5', 
            pd_local: 'local', 
            pd_type: 'type1', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.updateStimulation(0, 0, 0, updatedStimulation);
    
    const updated = store.session.electrodes[0].stimulationPoints[0].stimulations[0];
    expect(updated.time).toBe('2024-01-01T10:30:00Z');
    expect(updated.parameters.amplitude).toBe(3.0);
    expect(updated.task.category).toBe('memory');
    expect(updated.effect.observed_effect[0].comment).toBe('Updated effect');
    expect(store.isDirty).toBe(true);
});

test('updateStimulation handles out of bounds indices gracefully', () => {
    const store = new StimulationSessionStore();
    store.loadFromJson(JSON.stringify({ schemaVersion: 2, patientId: 'p1', electrodeParameters: { id: 't', manufacturer: '', model: 't', nContacts: 2, separation: 1, diameter: 2, length: 3 }, electrodes: [] }));
    store.addElectrode('E1');
    
    const stimulation = {
        time: '2024-01-01T10:00:00Z',
        parameters: new StimulationParameters({ amplitude: 2.0, duration: 5, frequency: 50, lengthPath: 300 }),
        task: { category: 'language', subcategory: 'naming', characteristic: 'overt' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    store.addStimulation(0, 0, stimulation);
    
    const updatedStimulation = {
        time: '2024-01-01T10:30:00Z',
        parameters: new StimulationParameters({ amplitude: 3.0, duration: 4, frequency: 60, lengthPath: 400 }),
        task: { category: 'memory', subcategory: 'recall', characteristic: 'verbal' },
        effect: { 
            observed_effect: [], 
            epi_manifestation: '', 
            contact_in_epi_zone: 'unknown', 
            contact_in_epi_zone_comments: '', 
            post_discharge: false, 
            pd_duration: undefined, 
            pd_local: 'local', 
            pd_type: '', 
            crisis: false, 
            crisis_comments: '' 
        }
    };
    
    // Try to update with invalid electrode index
    store.updateStimulation(999, 0, 0, updatedStimulation);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].time).toBe('2024-01-01T10:00:00Z');
    
    // Try to update with invalid stim point index
    store.updateStimulation(0, 999, 0, updatedStimulation);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].time).toBe('2024-01-01T10:00:00Z');
    
    // Try to update with invalid stimulation index
    store.updateStimulation(0, 0, 999, updatedStimulation);
    expect(store.session.electrodes[0].stimulationPoints[0].stimulations[0].time).toBe('2024-01-01T10:00:00Z');
});

test('loadFromJson restores the five most recent unique tasks and effects', () => {
    const source = new StimulationSessionStore();
    const config = { id: 'cfg', manufacturer: '', model: 'test', nContacts: 2, separation: 1, diameter: 1, length: 1 };
    source.loadFromJson(JSON.stringify({
        schemaVersion: 2,
        patientId: 'p1',
        electrodeParameters: config,
        usedElectrodeConfigs: [config],
        electrodes: [],
    }));
    source.addElectrode('E1');

    const tasks = ['Task 0', 'Task 1', 'Task 2', 'Task 3', 'Task 4', 'Task 0', 'Task 5'];
    const effects = ['Effect 0', 'Effect 1', 'Effect 2', 'Effect 3', 'Effect 4', 'Effect 1', 'Effect 5'];
    tasks.forEach((task, index) => {
        source.addStimulation(0, 0, {
            time: new Date(Date.UTC(2024, 0, 1, 10, index)).toISOString(),
            parameters: new StimulationParameters({ amplitude: index + 1 }),
            task: { category: task, subcategory: '', characteristic: '' },
            effect: {
                observed_effect: [{ class: effects[index], descriptor: '', details: '', comment: '' }],
                epi_manifestation: '',
                contact_in_epi_zone: 'unknown',
                contact_in_epi_zone_comments: '',
                post_discharge: false,
                pd_duration: undefined,
                pd_local: 'local',
                pd_type: '',
                crisis: false,
                crisis_comments: '',
            },
        });
    });

    const loaded = new StimulationSessionStore();
    loaded.loadFromJson(source.toJson());

    expect(loaded.lastTaskValues.map(task => task.category)).toEqual([
        'Task 5', 'Task 0', 'Task 4', 'Task 3', 'Task 2',
    ]);
    expect(loaded.lastCognitiveEffectValues.map(effect => effect.class)).toEqual([
        'Effect 5', 'Effect 1', 'Effect 4', 'Effect 3', 'Effect 2',
    ]);
    expect(loaded.lastParams.amplitude).toBe(7);
    expect(loaded.isDirty).toBe(false);
});

test('pushLastEffect does not retain effect comments', () => {
    const store = new StimulationSessionStore();
    const effectWithComment = {
        class: 'Sensory',
        descriptor: 'Visual',
        details: 'Illusion',
        comment: 'Do not retain this',
    } as StimulationObservedEffectFormValues;

    store.pushLastEffect(effectWithComment);

    expect(store.lastCognitiveEffectValues).toEqual([
        { class: 'Sensory', descriptor: 'Visual', details: 'Illusion', comment: '' },
    ]);
});
