-- Eventora Seed Data
USE `eventora`;

-- Delete existing records to avoid conflicts
DELETE FROM `registrations`;
DELETE FROM `events`;
DELETE FROM `users`;

-- Insert Users
-- Password hash for 'password123': $2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm
INSERT INTO `users` (`id`, `name`, `email`, `password`, `role`) VALUES
(1, 'System Admin', 'admin@eventora.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Admin'),
(2, 'Sarah Jenkins (Tech Org)', 'sarah@eventora.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Organizer'),
(3, 'Marcus Aurelius (Arts Org)', 'marcus@eventora.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Organizer'),
(4, 'Alice Johnson', 'alice@gmail.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Attendee'),
(5, 'Bob Smith', 'bob@gmail.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Attendee'),
(6, 'Charlie Brown', 'charlie@gmail.com', '$2a$10$k5MBuJz52gBBT6m/QRpXHuG16/Kv/KG2Qxe2POSsxr06s8D7PdZfm', 'Attendee');

-- Insert Events
INSERT INTO `events` (`id`, `organizer_id`, `title`, `description`, `date`, `time`, `location`, `venue`, `capacity`, `category`, `image_url`, `status`) VALUES
(1, 2, 'TechFuture Summit 2026', 'Explore the frontiers of AI, Web3, and edge computing. Meet industry-leading engineers and researchers.', '2026-09-15', '09:00:00', 'San Francisco', 'Moscone Center, Hall B', 100, 'Technology', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80', 'Approved'),
(2, 3, 'Acoustic Indie Nights', 'An intimate evening featuring live acoustic performances from local indie singer-songwriters.', '2026-10-05', '19:30:00', 'Austin', 'The Cozy Corner Cafe', 50, 'Music', 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80', 'Approved'),
(3, 2, 'Startup Venture Pitch Arena', 'Watch top-tier seed-stage startups pitch their business models to venture capitalists.', '2026-08-20', '14:00:00', 'New York', 'Nasdaq MarketSite Event Space', 40, 'Business', 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=800&q=80', 'Pending'),
(4, 3, 'Post-Modern Art Gallery Exhibition', 'Curated exhibition showcase presenting canvas paintings and digital installations from emerging contemporary artists.', '2026-11-12', '11:00:00', 'Chicago', 'Metropolitan Arts Center', 60, 'Arts & Culture', 'https://images.unsplash.com/photo-1531058020387-3be344559767?auto=format&fit=crop&w=800&q=80', 'Approved'),
(5, 3, 'Charity Fun Run & Marathon', 'A community-wide 5k run raising funds for local children hospitals and wellness programs.', '2026-09-27', '07:00:00', 'Denver', 'City Park Pavilion', 150, 'Sports', 'https://images.unsplash.com/photo-1502224562085-639556652f33?auto=format&fit=crop&w=800&q=80', 'Approved'),
(6, 2, 'Mastering Node.js Backend Architectures', 'Deep-dive intensive technical workshop on concurrency, streams, and clustering in Node.js applications.', '2026-08-05', '10:00:00', 'Online', 'Zoom Video Conference Link', 2, 'Education', 'https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=800&q=80', 'Approved'),
(7, 3, 'Sizzle & Spice Gourmet Food Fest', 'A food-tasting festival bringing together top chefs, food trucks, and local wineries.', '2026-10-18', '12:00:00', 'Los Angeles', 'Downtown Plaza Promenade', 250, 'Food', 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=800&q=80', 'Approved');

-- Insert Registrations
INSERT INTO `registrations` (`id`, `user_id`, `event_id`) VALUES
(1, 4, 1), -- Alice in TechFuture Summit
(2, 5, 1), -- Bob in TechFuture Summit
(3, 4, 2), -- Alice in Acoustic Indie Nights
(4, 6, 2), -- Charlie in Acoustic Indie Nights
(5, 4, 6), -- Alice in Node.js Workshop (Spot 1/2)
(6, 5, 6); -- Bob in Node.js Workshop (Spot 2/2 - Fully booked!)
