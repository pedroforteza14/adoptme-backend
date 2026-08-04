import GenericRepository from './GenericRepository.js';

export default class AdoptionRepository extends GenericRepository {
    constructor(dao) {
        super(dao);
    }

    getAdoptionById = (id) => this.getBy({ _id: id });
}
