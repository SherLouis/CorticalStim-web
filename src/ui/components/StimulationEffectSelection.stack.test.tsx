import { UseFormReturnType, useForm } from '@mantine/form';
import { render, fireEvent } from '@testing-library/react';

import { StimulationSessionStore } from '@/core/application/stores/stimulationSessionStore';
import StimulationEffectSelection from '@/ui/components/StimulationEffectSelection';
import { StimulationEffectsValues } from '@/ui/core/types';

beforeAll(() => {
    global.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };
});

const TestWrapper = ({ store, onForm }: {
    store: StimulationSessionStore;
    onForm: (form: UseFormReturnType<StimulationEffectsValues>) => void;
}) => {
    const form = useForm<StimulationEffectsValues>({
        initialValues: { observed_effect: [], epi_manifestation: "", contact_in_epi_zone: "unknown", contact_in_epi_zone_comments: "", post_discharge: false, pd_duration: undefined, pd_local: "local", pd_type: "", crisis: false, crisis_comments: "" }
    });
    onForm(form);
    return <StimulationEffectSelection form={form} observed_effect_last_values={store.lastCognitiveEffectValues} />;
};

describe('StimulationEffectSelection last-used effects', () => {
    it('adds multiple last-used effects and allows removing one', () => {
        const store = new StimulationSessionStore();
        // Pre-populate last cognitive effect values (as loadFromJson would do)
        store.pushLastEffect({ class: 'Sensory', descriptor: 'Visual', details: 'Illusion', comment: '' });
        store.pushLastEffect({ class: 'Motor', descriptor: 'Positive', details: '', comment: '' });

        let form: UseFormReturnType<StimulationEffectsValues> | undefined;
        const { container } = render(<TestWrapper store={store} onForm={currentForm => { form = currentForm; }} />);

        const btnA = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes('Sensory'));
        expect(btnA).toBeDefined();
        fireEvent.click(btnA!);
        expect(form?.values.observed_effect[0]).not.toBe(store.lastCognitiveEffectValues[0]);

        const btnB = Array.from(container.querySelectorAll('button')).find(b => b.textContent?.includes('Motor'));
        expect(btnB).toBeDefined();
        fireEvent.click(btnB!);

        expect(container.textContent).toContain('Sensory/Visual/Illusion');
        expect(container.textContent).toContain('Motor/Positive');

        const selectedMotorButton = Array.from(container.querySelectorAll('button')).find(button => button.textContent === 'Motor/Positive');
        const removeEffectButton = selectedMotorButton?.parentElement?.querySelectorAll('button')[1];
        expect(removeEffectButton).toBeDefined();
        fireEvent.click(removeEffectButton!);
        expect(Array.from(container.querySelectorAll('button')).filter(button => button.textContent === 'Motor/Positive')).toHaveLength(1);
        expect(store.lastCognitiveEffectValues).toHaveLength(2);
    });
});
