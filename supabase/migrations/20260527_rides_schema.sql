-- Create the rides table
CREATE TABLE IF NOT EXISTS public.rides (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    driver_id uuid REFERENCES public.profiles(id) NOT NULL,
    origin text NOT NULL,
    destination text NOT NULL,
    departure_time timestamp with time zone NOT NULL,
    available_seats integer NOT NULL CHECK (available_seats > 0),
    price_per_seat numeric NOT NULL CHECK (price_per_seat >= 0),
    status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'full', 'completed', 'cancelled')),
    created_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.rides ENABLE ROW LEVEL SECURITY;

-- Policies for rides

-- Everyone can view open rides
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Anyone can view open rides.'
    ) THEN
        CREATE POLICY "Anyone can view open rides." ON public.rides
            FOR SELECT USING (status = 'open');
    END IF;

    -- Drivers can view all their own rides
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Drivers can view own rides.'
    ) THEN
        CREATE POLICY "Drivers can view own rides." ON public.rides
            FOR SELECT USING (auth.uid() = driver_id);
    END IF;

    -- Authenticated users can insert rides (they become the driver)
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Users can create rides.'
    ) THEN
        CREATE POLICY "Users can create rides." ON public.rides
            FOR INSERT WITH CHECK (auth.uid() = driver_id);
    END IF;

    -- Drivers can update their own rides
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE policyname = 'Drivers can update own rides.'
    ) THEN
        CREATE POLICY "Drivers can update own rides." ON public.rides
            FOR UPDATE USING (auth.uid() = driver_id);
    END IF;
END
$$;
