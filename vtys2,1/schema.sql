
-- Kullanıcı Profilleri Tablosu
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id),
  full_name TEXT,
  avatar_url TEXT,
  role TEXT DEFAULT 'student' NOT NULL -- 'student' ya da 'teacher'
);

-- Sorular Tablosu
CREATE TABLE public.questions (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.users(id),
  question_type TEXT NOT NULL, -- 'mcq', 'true_false', 'fill_in_blank', 'matching'
  question_text TEXT NOT NULL,
  correct_answer TEXT,
  explanation TEXT,
  options JSONB, -- Çoktan seçmeli için seçenekler
  status TEXT DEFAULT 'draft' NOT NULL, -- 'draft', 'approved', 'rejected'
  difficulty TEXT, -- 'easy', 'medium', 'hard'
  topic TEXT,
  confidence_score FLOAT,
  approval_rate FLOAT,
  popularity_score INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Öğrenci Cevapları Tablosu
CREATE TABLE public.student_answers (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.users(id),
  question_id INT REFERENCES public.questions(id),
  answer TEXT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Yorumlar Tablosu
CREATE TABLE public.comments (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.users(id),
  question_id INT REFERENCES public.questions(id),
  comment_text TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Beğeniler Tablosu
CREATE TABLE public.likes (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.users(id),
  question_id INT REFERENCES public.questions(id),
  UNIQUE(user_id, question_id)
);

-- Favoriler Tablosu
CREATE TABLE public.favorites (
  id SERIAL PRIMARY KEY,
  user_id UUID REFERENCES public.users(id),
  question_id INT REFERENCES public.questions(id),
  UNIQUE(user_id, question_id)
);

-- RLS (Row Level Security) Politikaları
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

-- Kullanıcılar kendi profilini görebilir/güncelleyebilir
CREATE POLICY "Users can view and update their own profile"
ON public.users FOR ALL
USING (auth.uid() = id);

-- Öğretmenler tüm profilleri görebilir
CREATE POLICY "Teachers can view all profiles"
ON public.users FOR SELECT
USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'teacher'));

-- Herkes onaylanmış soruları görebilir
CREATE POLICY "Anyone can view approved questions"
ON public.questions FOR SELECT
USING (status = 'approved');

-- Öğretmenler tüm soruları görebilir
CREATE POLICY "Teachers can view all questions"
ON public.questions FOR SELECT
USING (EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND role = 'teacher'));

-- Kullanıcılar kendi cevaplarını görebilir
CREATE POLICY "Users can view their own answers"
ON public.student_answers FOR SELECT
USING (auth.uid() = user_id);

-- Kimliği doğrulanmış kullanıcılar yorum yapabilir
CREATE POLICY "Authenticated users can insert comments"
ON public.comments FOR INSERT
WITH CHECK (auth.role() = 'authenticated');

-- Herkes yorumları görebilir
CREATE POLICY "Anyone can view comments"
ON public.comments FOR SELECT
USING (true);

-- Kimliği doğrulanmış kullanıcılar beğeni ekleyebilir/kaldırabilir
CREATE POLICY "Authenticated users can manage likes"
ON public.likes FOR ALL
USING (auth.uid() = user_id);

-- Kimliği doğrulanmış kullanıcılar favori ekleyebilir/kaldırabilir
CREATE POLICY "Authenticated users can manage favorites"
ON public.favorites FOR ALL
USING (auth.uid() = user_id);
